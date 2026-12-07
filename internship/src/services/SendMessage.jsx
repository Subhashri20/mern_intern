
import { useEffect, useState } from "react";
import socket from "../socket";
import { Button } from "@/components/ui/button";

const SendMessage = () => {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = sessionStorage.getItem("chatToken");
    socket.auth = token ? { token } : {};

    const handleConnect = () => {
      setConnected(true);
      setError("");
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleMessage = (incomingMessage) => {
      setMessages((prev) => [...prev, incomingMessage]);
    };

    const handleConnectError = (connectionError) => {
      setConnected(false);
      setError(`Chat connection failed: ${connectionError.message}`);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("receive_group_message", handleMessage);
    socket.on("connect_error", handleConnectError);
    socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("receive_group_message", handleMessage);
      socket.off("connect_error", handleConnectError);
      socket.disconnect();
    };
  }, []);

  const connectServer = () => {
    const token = sessionStorage.getItem("chatToken");
    if (token) {
      socket.auth = { token };
    }

    if (!socket.connected) {
      socket.connect();
    }
  };

  const sendMessage = () => {
    const content = message.trim();
    if (!content || !socket.connected) return;

    setError("");
    socket.emit("send_group_message", { content }, (response) => {
      if (response.success) {
        setMessages((prev) => [...prev, response.message]);
        setMessage("");
      } else {
        setError(response.message);
      }
    });
  };

  return (
    <div className="p-5">
      <h1 className="text-xl font-bold">Socket Message Demo</h1>

      <p className="my-3">
        Status: {connected ? "Connected" : "Disconnected"}
      </p>

      <Button onClick={connectServer}>
        Connect to Server
      </Button>

      <div className="flex gap-2 my-4">
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type your message..."
          className="border rounded p-2"
        />

        <Button onClick={sendMessage} disabled={!connected || !message.trim()}>
          Send Message
        </Button>
      </div>

      <div className="mt-5">
        <h2 className="font-bold">Received Messages:</h2>

        {messages.map((chatMessage) => (
          <p key={chatMessage._id} className="my-2 text-black">
            {chatMessage.content}
          </p>
        ))}
      </div>
      {error && <p className="mt-3 text-red-600" role="alert">{error}</p>}
    </div>
  );
};

export default SendMessage;
