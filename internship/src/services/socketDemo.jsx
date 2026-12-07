
import { useEffect } from "react";
import socket from "../socket";

const SocketDemo = () => {

  useEffect(() => {
    socket.connect();

    return () => {
      socket.disconnect();
    };
  }, []);

  const sendMessage = () => {
    socket.emit("send_welcome");
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-5">
        Socket Message Demo
      </h2>

      <button
        onClick={sendMessage}
        className="bg-black text-white px-5 py-2 rounded"
      >
        Send
      </button>
    </div>
  );
};

export default SocketDemo;
