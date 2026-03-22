import { NextRequest, NextResponse } from 'next/server';

// Telegram Bot Webhook Handler
// Set your bot token in environment variables

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const WEBAPP_URL = process.env.NEXT_PUBLIC_WEBAPP_URL || process.env.VERCEL_URL 
  ? `https://${process.env.VERCEL_URL}` 
  : 'http://localhost:3000';

interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    from: {
      id: number;
      is_bot: boolean;
      first_name: string;
      last_name?: string;
      username?: string;
      language_code?: string;
    };
    chat: {
      id: number;
      type: string;
      title?: string;
      username?: string;
      first_name?: string;
      last_name?: string;
    };
    date: number;
    text?: string;
  };
  callback_query?: {
    id: string;
    from: {
      id: number;
      is_bot: boolean;
      first_name: string;
      last_name?: string;
      username?: string;
    };
    message?: {
      chat: { id: number };
      message_id: number;
    };
    data?: string;
  };
}

async function sendMessage(chatId: number, text: string, keyboard?: any) {
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
  
  const body: any = {
    chat_id: chatId,
    text: text,
    parse_mode: 'Markdown',
  };

  if (keyboard) {
    body.reply_markup = keyboard;
  }

  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function answerCallbackQuery(callbackQueryId: string, text?: string) {
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/answerCallbackQuery`;
  
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      callback_query_id: callbackQueryId,
      text: text || '',
    }),
  });
}

export async function POST(request: NextRequest) {
  try {
    const update: TelegramUpdate = await request.json();

    // Handle messages
    if (update.message?.text) {
      const chatId = update.message.chat.id;
      const text = update.message.text;

      if (text === '/start') {
        // Check if there's a start parameter (deep link)
        const startParam = text.split(' ')[1];
        
        if (startParam) {
          // User is joining via deep link
          await sendMessage(
            chatId,
            `🎮 *Joining Game*\n\nYou're joining game: \`${startParam}\`\n\nTap the button below to enter the game!`,
            {
              inline_keyboard: [
                [{ text: '🎮 Join Game', web_app: { url: `${WEBAPP_URL}?code=${startParam}` } }],
              ],
            }
          );
        } else {
          await sendMessage(
            chatId,
            `🎮 *වචන ක්‍රීඩාව - Word Game*\n\n` +
            `A multiplayer Sinhala word game where you fill 6 categories with words ` +
            `starting from a selected letter.\n\n` +
            `*Categories:*\n` +
            `👩 ගැහැනු - Girls' names\n` +
            `👨 පිරිමි - Boys' names\n` +
            `🌸 මල් - Flowers\n` +
            `🍎 පලතුරු - Fruits\n` +
            `🐕 සත්තු - Animals\n` +
            `🏙️ නගර - Cities`,
            {
              inline_keyboard: [
                [{ text: '🎮 Play Game', web_app: { url: WEBAPP_URL } }],
                [{ text: '📖 How to Play', callback_data: 'help' }],
                [{ text: '📋 Rules', callback_data: 'rules' }],
              ],
            }
          );
        }
      }

      if (text === '/help') {
        await sendMessage(
          chatId,
          `📖 *How to Play*\n\n` +
          `1. *Create a Game*: Tap "Create New Game"\n` +
          `2. *Share Code*: Share the 6-character code with friends\n` +
          `3. *Join Game*: Friends enter the code to join\n` +
          `4. *Wait for Players*: Need 3-12 players to start\n` +
          `5. *Play*: Fill all 6 categories with words starting from the letter\n` +
          `6. *Done*: First to finish triggers 20-second countdown\n` +
          `7. *Vote*: Judge other players' answers\n` +
          `8. *Score*: Unique = 10pts, Duplicate = 5pts`
        );
      }

      if (text === '/rules') {
        await sendMessage(
          chatId,
          `📋 *Game Rules*\n\n` +
          `*Scoring:*\n` +
          `• Unique valid word: 10 points\n` +
          `• Duplicate valid word: 5 points\n` +
          `• Invalid word: 0 points\n\n` +
          `*Gameplay:*\n` +
          `• 3-12 players per game\n` +
          `• 1-10 rounds (host chooses)\n` +
          `• 20-second countdown when first player finishes\n` +
          `• Vote on each answer (majority wins)\n\n` +
          `*Categories:*\n` +
          `Words must be real and start with the selected letter. ` +
          `Players vote on validity.`
        );
      }
    }

    // Handle callback queries
    if (update.callback_query) {
      const callbackQuery = update.callback_query;
      const chatId = callbackQuery.message?.chat.id;
      const data = callbackQuery.data;

      await answerCallbackQuery(callbackQuery.id);

      if (chatId) {
        if (data === 'help') {
          await sendMessage(
            chatId,
            'Tap "Play Game" to start!',
            {
              inline_keyboard: [
                [{ text: '🎮 Play Game', web_app: { url: WEBAPP_URL } }],
              ],
            }
          );
        }

        if (data === 'rules') {
          await sendMessage(
            chatId,
            'Ready to play?',
            {
              inline_keyboard: [
                [{ text: '🎮 Play Game', web_app: { url: WEBAPP_URL } }],
              ],
            }
          );
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Failed to process update' }, { status: 500 });
  }
}

// GET endpoint to set up webhook
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const setup = searchParams.get('setup');

  if (setup === 'true' && BOT_TOKEN) {
    const webhookUrl = `${request.nextUrl.origin}/api/telegram/webhook`;
    
    const response = await fetch(
      `https://api.telegram.org/bot${BOT_TOKEN}/setWebhook`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: webhookUrl }),
      }
    );

    const result = await response.json();
    return NextResponse.json(result);
  }

  return NextResponse.json({
    message: 'Telegram Webhook Handler',
    setup: `Visit ${request.nextUrl.origin}/api/telegram/webhook?setup=true to set up webhook`,
  });
}
