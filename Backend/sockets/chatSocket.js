const jwt = require('jsonwebtoken')
const cookie = require("cookie")
const mongoose = require('mongoose')
const Message = require('../models/Message')
const User = require('../models/User')

const initializeChatSocket = (io) => {
    io.use((socket, next) => {
        try {
            const cookieHeader = socket.handshake.headers.cookie || "";
            const cookies = cookie.parseCookie(cookieHeader);
            const token = socket.handshake.auth?.token || cookies.token;

            if (!token) {
                return next(new Error("Auth Error"))
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            socket.userId = decoded.id;

            next();

        } catch (error) {
            console.error("Socket authentication failed:", error.message);
            next(new Error("Invalid token"))
        }
    })

    io.on("connection", (socket) => {
        socket.join(`user:${socket.userId}`)
        socket.join("authenticated-chat")

        socket.on("send_message", async (payload = {}, acknowledge) => {
            const reply = typeof acknowledge === "function" ? acknowledge : () => {}
            const receiverId = typeof payload.receiverId === "string" ? payload.receiverId : ""
            const content = typeof payload.content === "string" ? payload.content.trim() : ""

            if (!mongoose.Types.ObjectId.isValid(receiverId)) {
                return reply({ success: false, message: "Enter a valid receiver user ID." })
            }

            if (!content || content.length > 2000) {
                return reply({ success: false, message: "Message must be between 1 and 2000 characters." })
            }

            if (receiverId === String(socket.userId)) {
                return reply({ success: false, message: "You cannot send a message to yourself." })
            }

            try {
                const recipientExists = await User.exists({ _id: receiverId })
                if (!recipientExists) {
                    return reply({ success: false, message: "Receiver user was not found." })
                }

                const savedMessage = await Message.create({
                    sender: socket.userId,
                    receiver: receiverId,
                    content
                })
                const message = {
                    _id: savedMessage._id.toString(),
                    sender: savedMessage.sender.toString(),
                    receiver: savedMessage.receiver.toString(),
                    content: savedMessage.content,
                    createdAt: savedMessage.createdAt
                }

                io.to(`user:${receiverId}`).emit("receive_message", message)
                reply({ success: true, message })
            } catch (error) {
                console.error("Failed to send chat message:", error)
                reply({ success: false, message: "Message could not be sent." })
            }
        })

        socket.on("send_group_message", async (payload = {}, acknowledge) => {
            const reply = typeof acknowledge === "function" ? acknowledge : () => {}
            const content = typeof payload.content === "string" ? payload.content.trim() : ""

            if (!content || content.length > 2000) {
                return reply({ success: false, message: "Message must be between 1 and 2000 characters." })
            }

            try {
                const connectedSockets = await io.in("authenticated-chat").fetchSockets()
                if (!connectedSockets.some((connectedSocket) => connectedSocket.id !== socket.id)) {
                    return reply({ success: false, message: "No other users are connected." })
                }

                const message = {
                    _id: new mongoose.Types.ObjectId().toString(),
                    sender: String(socket.userId),
                    content,
                    createdAt: new Date().toISOString()
                }

                socket.to("authenticated-chat").emit("receive_group_message", message)
                reply({ success: true, message })
            } catch (error) {
                console.error("Failed to broadcast chat message:", error)
                reply({ success: false, message: "Message could not be sent." })
            }
        })
    })
}

module.exports = initializeChatSocket;