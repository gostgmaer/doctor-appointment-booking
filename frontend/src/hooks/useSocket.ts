import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_BOOKING_API_URL?.replace('/api/v1', '') || 'http://localhost:3800';

export function useSocket(doctorId?: string) {
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    const s = io(SOCKET_URL);
    setSocket(s);

    if (doctorId) {
      s.emit('joinDoctorRoom', doctorId);
    }

    return () => {
      s.disconnect();
    };
  }, [doctorId]);

  return socket;
}