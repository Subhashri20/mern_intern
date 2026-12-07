import { useEffect, useRef, useState } from "react";
import socket from "../socket";

function Chat() {
  const [currentUserId] = useState(() => sessionStorage.getItem("chatUserId") || "");
  const [receiverId, setReceiverId] = useState("");
  const [content, setContent] = useState("");
  const [messages, setMessages] = useState([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");
  const receiverIdRef = useRef("");

  useEffect(() => {
    const token = sessionStorage.getItem("chatToken");
    if (token) {
      socket.auth = { token };
    }

    const handleConnect = () => {
      setConnected(true);
      setError("");
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleReceiveMessage = (message) => {
      if (String(message.sender) === receiverIdRef.current) {
        setMessages((prev) => [...prev, message]);
      }
    };

    const handleConnectError = (connectionError) => {
      setConnected(false);
      setError(`Chat connection failed: ${connectionError.message}`);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("receive_message", handleReceiveMessage);
    socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("receive_message", handleReceiveMessage);
      socket.disconnect();
    };
  }, []);

  const handleReceiverChange = (event) => {
    const nextReceiverId = event.target.value.trim();
    if (nextReceiverId !== receiverIdRef.current) {
      setMessages([]);
      receiverIdRef.current = nextReceiverId;
    }
    setReceiverId(event.target.value);
  };

  const sendMessage = () => {
    const trimmedContent = content.trim();
    if (!receiverId.trim() || !trimmedContent || !connected) {
      return;
    }

    setError("");
    socket.emit("send_message", { receiverId: receiverId.trim(), content: trimmedContent }, (response) => {
      if (response.success) {
        setMessages((prev) => [...prev, response.message]);
        setContent("");
      } else {
        setError(response.message);
      }
    });
  };

  return (
    <div className="max-w-xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">
        One-to-One Chat
      </h1>
      <p className="mb-4">
        Status: {connected ? "Connected" : "Disconnected"}
      </p>
      {currentUserId && (
        <p className="mb-4">
          Your user ID: <strong>{currentUserId}</strong>
        </p>
      )}
      <input
        type="text"
        placeholder="Enter receiver user ID"
        value={receiverId}
        onChange={handleReceiverChange}
        className="border p-2 w-full mb-4 rounded"
      />
      <div className="border rounded-lg p-4 h-80 overflow-y-auto mb-4">
        {messages.map((message) => {
          const isSent = String(message.sender) === currentUserId;

          return (
            <div
              key={message._id}
              className={`mb-2 flex ${isSent ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-lg p-3 ${
                  isSent ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-900"
                }`}
              >
                <p className="mb-1 text-xs font-semibold">
                  {isSent ? "Sent" : "Received"}
                </p>
                <p>{message.content}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Type your message..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="border p-2 flex-1 rounded"
          disabled={!connected}
        />
        <button
          onClick={sendMessage}
          disabled={!connected || !receiverId.trim() || !content.trim()}
          className="bg-blue-600 text-white px-5 rounded"
        >
          Send
        </button>
      </div>
      {error && <p className="mt-3 text-red-600" role="alert">{error}</p>}
    </div>
  );
}

export default Chat;