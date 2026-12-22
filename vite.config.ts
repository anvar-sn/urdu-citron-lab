import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { handleDuelGet, handleDuelPost } from './server/duelStore';
import { handleShopGet, handleShopPost } from './server/shopStore';
import { getRealLeaderboardData, handlePlayerPost } from './server/playerStore';

function duelDevApiPlugin(): Plugin {
  return {
    name: 'citron-duel-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/duel', (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');

        const parsed = new URL(req.url || '/', 'http://localhost');
        if (req.method === 'GET') {
          const roomCode = parsed.searchParams.get('room');
          const lite = parsed.searchParams.get('lite') === '1';
          handleDuelGet(roomCode, lite)
            .then(out => {
              res.statusCode = out.status;
              res.end(JSON.stringify(out.body));
            })
            .catch(() => {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: 'Duel API error' }));
            });
          return;
        }

        if (req.method === 'POST') {
          let raw = '';
          req.on('data', chunk => {
            raw += chunk;
          });
          req.on('end', () => {
            let body: Record<string, unknown> = {};
            try {
              body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
            } catch {
              body = {};
            }
            handleDuelPost(body)
              .then(out => {
                res.statusCode = out.status;
                res.end(JSON.stringify(out.body));
              })
              .catch(() => {
                res.statusCode = 500;
                res.end(JSON.stringify({ error: 'Duel API error' }));
              });
          });
          return;
        }

        res.statusCode = 405;
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
      });

      server.middlewares.use('/api/shop', (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');

        if (req.method === 'GET') {
          handleShopGet()
            .then(out => {
              res.statusCode = out.status;
              res.end(JSON.stringify(out.body));
            })
            .catch(() => {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: 'Shop API error' }));
            });
          return;
        }

        if (req.method === 'POST') {
          let raw = '';
          req.on('data', chunk => {
            raw += chunk;
          });
          req.on('end', () => {
            let body: Record<string, unknown> = {};
            try {
              body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
            } catch {
              body = {};
            }
            handleShopPost(body)
              .then(out => {
                res.statusCode = out.status;
                res.end(JSON.stringify(out.body));
              })
              .catch(() => {
                res.statusCode = 500;
                res.end(JSON.stringify({ error: 'Shop API error' }));
              });
          });
          return;
        }

        res.statusCode = 405;
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
      });

      server.middlewares.use('/api/leaderboard', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        getRealLeaderboardData(20)
          .then(out => {
            res.statusCode = 200;
            res.end(JSON.stringify(out));
          })
          .catch(() => {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: 'Leaderboard API error' }));
          });
      });

      server.middlewares.use('/api/player', (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method Not Allowed' }));
          return;
        }
        let raw = '';
        req.on('data', chunk => {
          raw += chunk;
        });
        req.on('end', () => {
          let body: Record<string, unknown> = {};
          try {
            body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
          } catch {
            body = {};
          }
          handlePlayerPost(body)
            .then(out => {
              res.statusCode = out.status;
              res.end(JSON.stringify(out.body));
            })
            .catch(() => {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: 'Player API error' }));
            });
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), duelDevApiPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'three-vendor': ['three'],
        },
      },
    },
  },
});
