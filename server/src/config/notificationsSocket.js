const authService = require('../services/auth.service');

// Rooms are derived from the verified token, never from what the client claims.
function roomsFor({ id, role }) {
  const rooms = [`user:${id}`, `role:${role}`];
  if (role === 'teacher')  rooms.push('role:professional_teacher');
  if (role === 'Educator') rooms.push('role:teacher');
  return rooms;
}

function setupNotificationsSocket(namespace) {
  namespace.use(async (socket, next) => {
    try {
      socket.data.user = await authService.authenticateToken(socket.handshake.auth?.token);
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  namespace.on('connection', (socket) => socket.join(roomsFor(socket.data.user)));
}

module.exports = { setupNotificationsSocket };
