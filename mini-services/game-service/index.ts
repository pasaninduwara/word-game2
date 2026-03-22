import { Server } from "socket.io";
import { PrismaClient } from "@prisma/client";

// Prisma client with correct database path
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: "file:../../db/custom.db"
    }
  }
});

const PORT = 3003;

// Sinhala alphabet letters (consonants commonly used)
const SINHALA_LETTERS = [
  "අ", "ආ", "ඉ", "ඊ", "උ", "ඌ", "එ", "ඔ", "ක", "ඛ", "ග", "ඝ", "ඞ", "ඟ",
  "ච", "ඡ", "ජ", "ඣ", "ඤ", "ඥ", "ට", "ඨ", "ඩ", "ඪ", "ණ", "ත", "ථ", "ද",
  "ධ", "න", "ප", "ඵ", "බ", "භ", "ම", "ය", "ර", "ල", "ව", "ස", "හ", "ළ", "ෆ"
];

// Categories for the game
const CATEGORIES = [
  "ගැහැනු",  // Girls' names
  "පිරිමි",   // Boys' names
  "මල්",      // Flowers
  "පලතුරු",   // Fruits
  "සත්තු",    // Animals
  "නගර"      // Cities
];

// In-memory game state for active games
const activeGames = new Map<string, any>();
const playerSockets = new Map<string, string>(); // telegramId -> socketId
const countdownTimers = new Map<string, NodeJS.Timeout>(); // gameCode -> timer

const io = new Server(PORT, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

console.log(`Game WebSocket Service running on port ${PORT}`);

// Generate unique 6-character alphanumeric code
function generateGameCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Get random letter
function getRandomLetter(): string {
  return SINHALA_LETTERS[Math.floor(Math.random() * SINHALA_LETTERS.length)];
}

// Broadcast game state to all players in a game
async function broadcastGameState(gameCode: string, event: string, data: any) {
  const game = await prisma.game.findUnique({
    where: { code: gameCode },
    include: {
      players: {
        orderBy: { joinedAt: "asc" }
      }
    }
  });
  
  if (game) {
    io.to(gameCode).emit(event, { ...data, game });
  }
}

// Get current round with answers
async function getCurrentRoundWithAnswers(gameCode: string) {
  const game = await prisma.game.findUnique({
    where: { code: gameCode },
    include: {
      rounds: {
        orderBy: { roundNumber: "desc" },
        take: 1,
        include: {
          answers: {
            include: {
              player: true,
              votes: true
            }
          }
        }
      }
    }
  });
  
  return game?.rounds[0] || null;
}

io.on("connection", (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Create a new game lobby
  socket.on("create_game", async (data: {
    telegramId: string;
    username?: string;
    firstName: string;
    lastName?: string;
    photoUrl?: string;
    totalRounds?: number;
    maxPlayers?: number;
    letterMode?: string;
  }) => {
    try {
      // Generate unique code
      let code = generateGameCode();
      let existingGame = await prisma.game.findUnique({ where: { code } });
      while (existingGame) {
        code = generateGameCode();
        existingGame = await prisma.game.findUnique({ where: { code } });
      }

      // Create game
      const game = await prisma.game.create({
        data: {
          code,
          adminId: data.telegramId,
          totalRounds: data.totalRounds || 3,
          maxPlayers: data.maxPlayers || 6,
          letterMode: data.letterMode || "random"
        }
      });

      // Add creator as first player
      const player = await prisma.player.create({
        data: {
          gameId: game.id,
          telegramId: data.telegramId,
          username: data.username,
          firstName: data.firstName,
          lastName: data.lastName,
          photoUrl: data.photoUrl
        }
      });

      // Join socket room
      socket.join(code);
      playerSockets.set(data.telegramId, socket.id);

      // Broadcast game created
      socket.emit("game_created", { game, player });
      
      console.log(`Game created: ${code} by ${data.telegramId}`);
    } catch (error) {
      console.error("Error creating game:", error);
      socket.emit("error", { message: "Failed to create game" });
    }
  });

  // Join an existing game
  socket.on("join_game", async (data: {
    code: string;
    telegramId: string;
    username?: string;
    firstName: string;
    lastName?: string;
    photoUrl?: string;
  }) => {
    try {
      const game = await prisma.game.findUnique({
        where: { code: data.code.toUpperCase() },
        include: { players: true }
      });

      if (!game) {
        socket.emit("error", { message: "Game not found" });
        return;
      }

      if (game.status !== "waiting") {
        socket.emit("error", { message: "Game already in progress" });
        return;
      }

      if (game.players.length >= game.maxPlayers) {
        socket.emit("error", { message: "Game is full" });
        return;
      }

      // Check if player already in game
      const existingPlayer = game.players.find(p => p.telegramId === data.telegramId);
      
      if (existingPlayer) {
        // Rejoin existing player
        await prisma.player.update({
          where: { id: existingPlayer.id },
          data: { isOnline: true }
        });
        socket.join(data.code.toUpperCase());
        playerSockets.set(data.telegramId, socket.id);
        
        const updatedGame = await prisma.game.findUnique({
          where: { code: data.code.toUpperCase() },
          include: { players: true }
        });
        
        socket.emit("game_joined", { game: updatedGame, player: existingPlayer });
        await broadcastGameState(data.code.toUpperCase(), "player_joined", { player: existingPlayer });
        return;
      }

      // Add new player
      const player = await prisma.player.create({
        data: {
          gameId: game.id,
          telegramId: data.telegramId,
          username: data.username,
          firstName: data.firstName,
          lastName: data.lastName,
          photoUrl: data.photoUrl
        }
      });

      // Join socket room
      socket.join(data.code.toUpperCase());
      playerSockets.set(data.telegramId, socket.id);

      // Get updated game with all players
      const updatedGame = await prisma.game.findUnique({
        where: { code: data.code.toUpperCase() },
        include: { players: true }
      });

      // Broadcast player joined
      socket.emit("game_joined", { game: updatedGame, player });
      await broadcastGameState(data.code.toUpperCase(), "player_joined", { player });
      
      console.log(`Player ${data.telegramId} joined game ${data.code}`);
    } catch (error) {
      console.error("Error joining game:", error);
      socket.emit("error", { message: "Failed to join game" });
    }
  });

  // Leave game
  socket.on("leave_game", async (data: { gameCode: string; telegramId: string }) => {
    try {
      const game = await prisma.game.findUnique({
        where: { code: data.gameCode },
        include: { players: true }
      });

      if (!game) return;

      const player = game.players.find(p => p.telegramId === data.telegramId);
      if (!player) return;

      // If game hasn't started, remove player completely
      if (game.status === "waiting") {
        await prisma.player.delete({ where: { id: player.id } });
        
        // If admin left and there are other players, assign new admin
        if (game.adminId === data.telegramId && game.players.length > 1) {
          const newAdmin = game.players.find(p => p.telegramId !== data.telegramId);
          if (newAdmin) {
            await prisma.game.update({
              where: { id: game.id },
              data: { adminId: newAdmin.telegramId }
            });
          }
        }
      } else {
        // Mark as offline instead of removing
        await prisma.player.update({
          where: { id: player.id },
          data: { isOnline: false }
        });
      }

      socket.leave(data.gameCode);
      playerSockets.delete(data.telegramId);
      
      await broadcastGameState(data.gameCode, "player_left", { telegramId: data.telegramId });
    } catch (error) {
      console.error("Error leaving game:", error);
    }
  });

  // Update game settings (admin only)
  socket.on("update_settings", async (data: {
    gameCode: string;
    adminId: string;
    totalRounds?: number;
    maxPlayers?: number;
    letterMode?: string;
  }) => {
    try {
      const game = await prisma.game.findUnique({
        where: { code: data.gameCode }
      });

      if (!game || game.adminId !== data.adminId) {
        socket.emit("error", { message: "Not authorized" });
        return;
      }

      const updateData: any = {};
      if (data.totalRounds !== undefined) updateData.totalRounds = data.totalRounds;
      if (data.maxPlayers !== undefined) updateData.maxPlayers = data.maxPlayers;
      if (data.letterMode !== undefined) updateData.letterMode = data.letterMode;

      const updatedGame = await prisma.game.update({
        where: { code: data.gameCode },
        data: updateData,
        include: { players: true }
      });

      io.to(data.gameCode).emit("settings_updated", { game: updatedGame });
    } catch (error) {
      console.error("Error updating settings:", error);
      socket.emit("error", { message: "Failed to update settings" });
    }
  });

  // Kick player (admin only)
  socket.on("kick_player", async (data: {
    gameCode: string;
    adminId: string;
    playerId: string;
  }) => {
    try {
      const game = await prisma.game.findUnique({
        where: { code: data.gameCode }
      });

      if (!game || game.adminId !== data.adminId) {
        socket.emit("error", { message: "Not authorized" });
        return;
      }

      const player = await prisma.player.findUnique({
        where: { id: data.playerId }
      });

      if (player) {
        await prisma.player.delete({ where: { id: data.playerId } });
        
        // Notify kicked player
        const kickedSocketId = playerSockets.get(player.telegramId);
        if (kickedSocketId) {
          io.to(kickedSocketId).emit("kicked", { message: "You have been removed from the game" });
        }
        
        await broadcastGameState(data.gameCode, "player_kicked", { playerId: data.playerId });
      }
    } catch (error) {
      console.error("Error kicking player:", error);
      socket.emit("error", { message: "Failed to kick player" });
    }
  });

  // Start game
  socket.on("start_game", async (data: { gameCode: string; adminId: string }) => {
    try {
      const game = await prisma.game.findUnique({
        where: { code: data.gameCode },
        include: { players: true }
      });

      if (!game || game.adminId !== data.adminId) {
        socket.emit("error", { message: "Not authorized" });
        return;
      }

      if (game.players.length < 3) {
        socket.emit("error", { message: "Need at least 3 players to start" });
        return;
      }

      // Select first letter
      const letter = getRandomLetter();

      // Update game status
      const updatedGame = await prisma.game.update({
        where: { code: data.gameCode },
        data: {
          status: "playing",
          currentLetter: letter,
          currentRound: 1
        },
        include: { players: true }
      });

      // Create first round
      const round = await prisma.round.create({
        data: {
          gameId: game.id,
          roundNumber: 1,
          letter,
          status: "playing",
          startedAt: new Date()
        }
      });

      // Reset player done status
      await prisma.player.updateMany({
        where: { gameId: game.id },
        data: { isDone: false }
      });

      io.to(data.gameCode).emit("game_started", { 
        game: updatedGame, 
        round,
        letter,
        categories: CATEGORIES
      });

      console.log(`Game ${data.gameCode} started with letter ${letter}`);
    } catch (error) {
      console.error("Error starting game:", error);
      socket.emit("error", { message: "Failed to start game" });
    }
  });

  // Submit answer
  socket.on("submit_answer", async (data: {
    gameCode: string;
    telegramId: string;
    roundId: string;
    categoryIndex: number;
    word: string;
  }) => {
    try {
      const player = await prisma.player.findFirst({
        where: {
          telegramId: data.telegramId,
          game: { code: data.gameCode }
        }
      });

      if (!player) return;

      // Upsert answer
      const existingAnswer = await prisma.answer.findUnique({
        where: {
          roundId_playerId_category: {
            roundId: data.roundId,
            playerId: player.id,
            category: data.categoryIndex.toString()
          }
        }
      });

      if (existingAnswer) {
        await prisma.answer.update({
          where: { id: existingAnswer.id },
          data: { word: data.word }
        });
      } else {
        await prisma.answer.create({
          data: {
            roundId: data.roundId,
            playerId: player.id,
            category: data.categoryIndex.toString(),
            word: data.word
          }
        });
      }

      // Notify others (optional - for real-time typing indication)
      socket.to(data.gameCode).emit("answer_submitted", {
        telegramId: data.telegramId,
        categoryIndex: data.categoryIndex
      });
    } catch (error) {
      console.error("Error submitting answer:", error);
    }
  });

  // Player done
  socket.on("player_done", async (data: { gameCode: string; telegramId: string }) => {
    try {
      const game = await prisma.game.findUnique({
        where: { code: data.gameCode },
        include: { players: true, rounds: { orderBy: { roundNumber: "desc" }, take: 1 } }
      });

      if (!game || game.status !== "playing") return;

      const player = game.players.find(p => p.telegramId === data.telegramId);
      if (!player) return;

      // Check if player has filled all categories
      const currentRound = game.rounds[0];
      const answers = await prisma.answer.findMany({
        where: { roundId: currentRound.id, playerId: player.id }
      });

      if (answers.length < 6) {
        socket.emit("error", { message: "Fill all categories first" });
        return;
      }

      // Mark player as done
      await prisma.player.update({
        where: { id: player.id },
        data: { isDone: true }
      });

      // Check if this is the first player done
      const updatedPlayers = await prisma.player.findMany({
        where: { gameId: game.id }
      });
      const donePlayers = updatedPlayers.filter(p => p.isDone);
      
      if (donePlayers.length === 1) {
        // First player done - start countdown
        const countdownEnd = new Date(Date.now() + 20000); // 20 seconds
        
        await prisma.game.update({
          where: { code: data.gameCode },
          data: { status: "countdown", countdownEnd }
        });

        await prisma.round.update({
          where: { id: currentRound.id },
          data: { status: "countdown", countdownEnd }
        });

        io.to(data.gameCode).emit("countdown_started", {
          countdownEnd: countdownEnd.toISOString(),
          firstDonePlayer: player
        });

        // Set timeout to end countdown
        const timer = setTimeout(async () => {
          await endCountdown(data.gameCode);
        }, 20000);
        countdownTimers.set(data.gameCode, timer);

        console.log(`Countdown started in game ${data.gameCode}`);
      } else {
        // Just notify others
        io.to(data.gameCode).emit("player_finished", { telegramId: data.telegramId });
      }
    } catch (error) {
      console.error("Error in player_done:", error);
    }
  });

  // Vote on answer
  socket.on("vote", async (data: {
    gameCode: string;
    voterTelegramId: string;
    answerId: string;
    isValid: boolean;
  }) => {
    try {
      const voter = await prisma.player.findFirst({
        where: {
          telegramId: data.voterTelegramId,
          game: { code: data.gameCode }
        }
      });

      if (!voter) return;

      // Upsert vote
      const existingVote = await prisma.vote.findUnique({
        where: {
          answerId_voterId: {
            answerId: data.answerId,
            voterId: voter.id
          }
        }
      });

      if (existingVote) {
        await prisma.vote.update({
          where: { id: existingVote.id },
          data: { isValid: data.isValid }
        });
      } else {
        await prisma.vote.create({
          data: {
            answerId: data.answerId,
            voterId: voter.id,
            isValid: data.isValid
          }
        });
      }

      // Notify others of vote
      io.to(data.gameCode).emit("vote_cast", {
        voterTelegramId: data.voterTelegramId,
        answerId: data.answerId,
        isValid: data.isValid
      });
    } catch (error) {
      console.error("Error voting:", error);
    }
  });

  // Get voting answers for a category
  socket.on("get_voting_answers", async (data: {
    gameCode: string;
    categoryIndex: number;
    telegramId: string;
  }) => {
    try {
      const game = await prisma.game.findUnique({
        where: { code: data.gameCode },
        include: {
          rounds: {
            orderBy: { roundNumber: "desc" },
            take: 1
          }
        }
      });

      if (!game || game.rounds.length === 0) {
        socket.emit("voting_answers", { answers: [], categoryIndex: data.categoryIndex });
        return;
      }

      const currentRound = game.rounds[0];
      
      const answers = await prisma.answer.findMany({
        where: {
          roundId: currentRound.id,
          category: data.categoryIndex.toString()
        },
        include: {
          player: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              photoUrl: true,
              telegramId: true
            }
          },
          votes: true
        }
      });

      // Get current player for myVote
      const currentPlayer = await prisma.player.findFirst({
        where: {
          telegramId: data.telegramId,
          gameId: game.id
        }
      });

      // Check for duplicates
      const wordCounts: Record<string, number> = {};
      answers.forEach(a => {
        const lowerWord = a.word.toLowerCase().trim();
        wordCounts[lowerWord] = (wordCounts[lowerWord] || 0) + 1;
      });

      const votingAnswers = answers.map(a => {
        const isDuplicate = wordCounts[a.word.toLowerCase().trim()] > 1;
        const myVote = currentPlayer 
          ? a.votes.find(v => v.voterId === currentPlayer.id)?.isValid ?? null
          : null;
        
        return {
          id: a.id,
          playerId: a.playerId,
          word: a.word,
          player: a.player,
          isDuplicate,
          myVote
        };
      });

      socket.emit("voting_answers", { 
        answers: votingAnswers, 
        categoryIndex: data.categoryIndex 
      });
    } catch (error) {
      console.error("Error getting voting answers:", error);
      socket.emit("voting_answers", { answers: [], categoryIndex: data.categoryIndex });
    }
  });

  // Next category in voting
  socket.on("next_category", async (data: { gameCode: string; adminId: string }) => {
    try {
      const game = await prisma.game.findUnique({
        where: { code: data.gameCode }
      });

      if (!game || game.adminId !== data.adminId) return;

      const newCategory = Math.min(game.currentCategory + 1, 5);
      await prisma.game.update({
        where: { code: data.gameCode },
        data: { currentCategory: newCategory }
      });

      io.to(data.gameCode).emit("category_changed", { categoryIndex: newCategory });
    } catch (error) {
      console.error("Error changing category:", error);
    }
  });

  // Calculate round scores
  socket.on("calculate_scores", async (data: { gameCode: string; roundId: string }) => {
    try {
      const round = await prisma.round.findUnique({
        where: { id: data.roundId },
        include: {
          answers: {
            include: {
              votes: true,
              player: true
            }
          },
          game: {
            include: { players: true }
          }
        }
      });

      if (!round) return;

      // Group answers by category
      const answersByCategory: Record<string, typeof round.answers> = {};
      for (const answer of round.answers) {
        if (!answersByCategory[answer.category]) {
          answersByCategory[answer.category] = [];
        }
        answersByCategory[answer.category].push(answer);
      }

      // Calculate scores for each answer
      for (const [category, answers] of Object.entries(answersByCategory)) {
        // Check for duplicates
        const wordCounts: Record<string, number> = {};
        for (const answer of answers) {
          const lowerWord = answer.word.toLowerCase().trim();
          wordCounts[lowerWord] = (wordCounts[lowerWord] || 0) + 1;
        }

        for (const answer of answers) {
          const lowerWord = answer.word.toLowerCase().trim();
          const isDuplicate = wordCounts[lowerWord] > 1;
          
          // Check if valid based on votes (majority)
          const validVotes = answer.votes.filter(v => v.isValid).length;
          const totalVotes = answer.votes.length;
          const isValid = totalVotes > 0 ? validVotes > totalVotes / 2 : false;

          // Calculate points
          let points = 0;
          if (isValid) {
            points = isDuplicate ? 5 : 10;
          }

          await prisma.answer.update({
            where: { id: answer.id },
            data: { isValid, isDuplicate, points }
          });

          // Update player total score
          await prisma.player.update({
            where: { id: answer.playerId },
            data: { totalScore: { increment: points } }
          });
        }
      }

      // Get updated scores
      const players = await prisma.player.findMany({
        where: { gameId: round.gameId },
        orderBy: { totalScore: "desc" }
      });

      io.to(data.gameCode).emit("scores_calculated", { players });
    } catch (error) {
      console.error("Error calculating scores:", error);
    }
  });

  // Next round
  socket.on("next_round", async (data: { gameCode: string; adminId: string }) => {
    try {
      const game = await prisma.game.findUnique({
        where: { code: data.gameCode }
      });

      if (!game || game.adminId !== data.adminId) return;

      const newRoundNum = game.currentRound + 1;

      if (newRoundNum > game.totalRounds) {
        // Game finished
        await prisma.game.update({
          where: { code: data.gameCode },
          data: { status: "finished" }
        });

        const players = await prisma.player.findMany({
          where: { gameId: game.id },
          orderBy: { totalScore: "desc" }
        });

        io.to(data.gameCode).emit("game_finished", { players });
        return;
      }

      // Select new letter
      const letter = getRandomLetter();

      // Update game
      const updatedGame = await prisma.game.update({
        where: { code: data.gameCode },
        data: {
          currentRound: newRoundNum,
          currentLetter: letter,
          currentCategory: 0,
          status: "playing",
          countdownEnd: null
        },
        include: { players: true }
      });

      // Create new round
      const round = await prisma.round.create({
        data: {
          gameId: game.id,
          roundNumber: newRoundNum,
          letter,
          status: "playing",
          startedAt: new Date()
        }
      });

      // Reset player done status
      await prisma.player.updateMany({
        where: { gameId: game.id },
        data: { isDone: false }
      });

      io.to(data.gameCode).emit("round_started", {
        game: updatedGame,
        round,
        letter
      });
    } catch (error) {
      console.error("Error starting next round:", error);
    }
  });

  // Play again
  socket.on("play_again", async (data: { gameCode: string; adminId: string }) => {
    try {
      const game = await prisma.game.findUnique({
        where: { code: data.gameCode },
        include: { players: true }
      });

      if (!game || game.adminId !== data.adminId) return;

      // Reset all player scores
      await prisma.player.updateMany({
        where: { gameId: game.id },
        data: { totalScore: 0, isDone: false }
      });

      // Delete old rounds and answers
      await prisma.vote.deleteMany({
        where: { answer: { round: { gameId: game.id } } }
      });
      await prisma.answer.deleteMany({
        where: { round: { gameId: game.id } }
      });
      await prisma.round.deleteMany({
        where: { gameId: game.id }
      });

      // Reset game
      const updatedGame = await prisma.game.update({
        where: { code: data.gameCode },
        data: {
          status: "waiting",
          currentRound: 1,
          currentLetter: null,
          currentCategory: 0,
          countdownEnd: null
        },
        include: { players: true }
      });

      io.to(data.gameCode).emit("game_reset", { game: updatedGame });
    } catch (error) {
      console.error("Error resetting game:", error);
    }
  });

  socket.on("disconnect", () => {
    console.log(`Client disconnected: ${socket.id}`);
    
    // Find and mark player as offline
    for (const [telegramId, socketId] of playerSockets.entries()) {
      if (socketId === socket.id) {
        playerSockets.delete(telegramId);
        break;
      }
    }
  });
});

// Helper function to end countdown
async function endCountdown(gameCode: string) {
  try {
    // Clear the timer
    const timer = countdownTimers.get(gameCode);
    if (timer) {
      clearTimeout(timer);
      countdownTimers.delete(gameCode);
    }

    const game = await prisma.game.findUnique({
      where: { code: gameCode },
      include: { rounds: { orderBy: { roundNumber: "desc" }, take: 1 } }
    });

    if (!game || game.rounds.length === 0) return;

    const currentRound = game.rounds[0];

    // Update round status to voting
    await prisma.round.update({
      where: { id: currentRound.id },
      data: { status: "voting" }
    });

    await prisma.game.update({
      where: { code: gameCode },
      data: { status: "voting", currentCategory: 0 }
    });

    io.to(gameCode).emit("countdown_ended", { roundId: currentRound.id });
    
    console.log(`Countdown ended in game ${gameCode}, voting phase started`);
  } catch (error) {
    console.error("Error ending countdown:", error);
  }
}
