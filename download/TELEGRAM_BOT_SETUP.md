# වචන ක්‍රීඩාව - Telegram WebApp Word Game

A multiplayer Sinhala word game built as a Telegram WebApp. Players compete to fill 6 categories with words starting from a selected letter.

## 🎮 Game Features

- **6 Categories**: ගැහැනු (Girls), පිරිමි (Boys), මල් (Flowers), පලතුරු (Fruits), සත්තු (Animals), නගර (Cities)
- **Real-time Multiplayer**: 3-12 players via WebSocket
- **Telegram Integration**: Auto user authentication, theme support
- **Voting System**: Players vote on answer validity
- **Scoring**: Unique words = 10 points, Duplicates = 5 points

---

## 📋 Prerequisites

1. **Node.js 18+** installed
2. **Bun** package manager (`npm install -g bun`)
3. A **Telegram Bot Token** (from @BotFather)
4. A hosting service (Vercel, Railway, Render, or any Node.js host)

---

## 🚀 Step-by-Step Setup

### Step 1: Create a Telegram Bot

1. Open Telegram and search for **@BotFather**
2. Send the command `/newbot`
3. Follow the prompts:
   - Enter bot name (e.g., "Word Game Bot")
   - Enter bot username (must end with `bot`, e.g., `MyWordGameBot`)
4. **Save the Bot Token** - you'll need it later!

### Step 2: Configure Bot Menu Button

1. In @BotFather, send `/mybots`
2. Select your bot
3. Click "Bot Settings" → "Menu Button"
4. Send your WebApp URL (e.g., `https://your-domain.com`)

### Step 3: Set Up the Project

```bash
# Clone or download the project
cd my-project

# Install dependencies
bun install

# Generate Prisma client
bun run db:generate

# Push database schema
bun run db:push
```

### Step 4: Environment Variables

Create a `.env` file in the root directory:

```env
DATABASE_URL="file:./db/custom.db"
```

### Step 5: Run Locally for Testing

```bash
# Start the development server
bun run dev

# The app will be available at http://localhost:3000
```

### Step 6: Deploy to Production

#### Option A: Vercel (Recommended for Next.js)

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Import your repository
4. Set environment variables in Vercel dashboard
5. Deploy!

#### Option B: Railway

1. Go to [railway.app](https://railway.app)
2. Create a new project from GitHub
3. Add environment variables
4. Deploy!

#### Option C: Render

1. Go to [render.com](https://render.com)
2. Create a new Web Service
3. Connect your GitHub repo
4. Set build command: `bun install && bun run build`
5. Set start command: `bun run start`
6. Deploy!

---

## 🔧 Telegram WebApp Configuration

### Step 7: Set WebApp URL in BotFather

After deployment, update your bot:

1. Open @BotFather
2. Send `/mybots` and select your bot
3. Go to "Bot Settings" → "Menu Button"
4. Enter your deployed URL (e.g., `https://your-game.vercel.app`)

### Step 8: Optional - Add Bot Commands

In @BotFather:

```
/setcommands

start - Start the game
help - How to play
```

---

## 📁 Project Structure

```
my-project/
├── src/
│   ├── app/
│   │   ├── page.tsx           # Main game page
│   │   ├── layout.tsx         # App layout
│   │   ├── globals.css        # Global styles
│   │   └── api/               # API routes
│   ├── components/
│   │   ├── game/              # Game components
│   │   │   ├── HomeScreen.tsx
│   │   │   ├── Lobby.tsx
│   │   │   ├── GamePlayScreen.tsx
│   │   │   ├── CountdownScreen.tsx
│   │   │   ├── VotingScreen.tsx
│   │   │   ├── RoundEndScreen.tsx
│   │   │   └── GameEndScreen.tsx
│   │   └── ui/                # shadcn/ui components
│   ├── contexts/
│   │   └── TelegramContext.tsx # Telegram SDK integration
│   ├── store/
│   │   └── gameStore.ts       # Zustand state management
│   ├── types/
│   │   └── game.ts            # TypeScript types
│   └── lib/
│       └── db.ts              # Prisma client
├── mini-services/
│   └── game-service/
│       ├── index.ts           # Socket.IO server
│       └── prisma/
│           └── schema.prisma  # Database schema
├── prisma/
│   └── schema.prisma          # Main database schema
└── package.json
```

---

## 🎯 Game Flow

1. **Home Screen**: Create or join a game with a 6-character code
2. **Lobby**: Wait for players (minimum 3), admin sets game settings
3. **Playing**: Fill 6 categories with words starting from the selected letter
4. **Countdown**: First player done triggers 20-second countdown
5. **Voting**: Vote on all answers for each category
6. **Round End**: View scores, proceed to next round
7. **Game End**: Final leaderboard, winner celebration

---

## 🔌 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/game/answers` | GET | Get voting answers for a category |

### WebSocket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `create_game` | Client → Server | Create a new game lobby |
| `join_game` | Client → Server | Join an existing game |
| `start_game` | Client → Server | Start the game (admin only) |
| `submit_answer` | Client → Server | Submit a word answer |
| `player_done` | Client → Server | Mark player as finished |
| `vote` | Client → Server | Vote on an answer |
| `game_started` | Server → Client | Game has started |
| `countdown_started` | Server → Client | Countdown began |
| `countdown_ended` | Server → Client | Countdown finished |
| `voting_answers` | Server → Client | Answers for voting |

---

## 🎨 Telegram Theme Support

The app automatically adapts to Telegram's theme:

- Light/Dark mode detection
- Uses `themeParams` from Telegram SDK
- Colors automatically update on theme change

---

## 🔒 Security Considerations

1. **Input Validation**: All user inputs are validated
2. **Rate Limiting**: Consider adding rate limiting for production
3. **Authentication**: Telegram user ID is used for identification
4. **Data Sanitization**: All database inputs are sanitized

---

## 🐛 Troubleshooting

### Common Issues

**1. "Game not found" error**
- Make sure the game code is correct (6 characters, case-insensitive)
- The game might have already started or finished

**2. "Need at least 3 players" error**
- Wait for more players to join before starting

**3. Connection issues**
- Check if the WebSocket service is running
- Verify the port configuration (default: 3003)

**4. Theme not applying**
- Make sure the app is opened within Telegram
- Check if `@twa-dev/sdk` is properly imported

### Debug Mode

Open browser console in Telegram Desktop (Ctrl+Shift+J) to see debug logs.

---

## 📝 Development Commands

```bash
# Install dependencies
bun install

# Start development server
bun run dev

# Build for production
bun run build

# Start production server
bun run start

# Push database changes
bun run db:push

# Generate Prisma client
bun run db:generate

# Run linting
bun run lint
```

---

## 🌐 Production Deployment Checklist

- [ ] Set up Telegram Bot with @BotFather
- [ ] Deploy backend service
- [ ] Configure environment variables
- [ ] Update bot Menu Button URL
- [ ] Test game flow with multiple players
- [ ] Monitor WebSocket connections
- [ ] Set up error tracking (optional: Sentry)

---

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Review the game flow documentation
3. Check browser console for errors

---

## 📄 License

MIT License - Feel free to use and modify for your projects!
