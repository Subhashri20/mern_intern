const { model } = require('mongoose');
const openrouter = require('../config/openRouter');
const askAI = async (req, res) => {
    try {
        const prompt = req.body?.prompt;
        if (typeof prompt !== 'string' || !prompt.trim()) {
            return res.status(400).json({ message: 'Prompt is required.' });
        }
        if (prompt.length > 2000) {
            return res.status(400).json({ message: 'Prompt must be 2000 characters or fewer.' });
        }
        const response = await openrouter.chat.completions.create({
            model:'nvidia/nemotron-3-ultra-550b-a55b:free',
            messages: [
                {
                    role: 'user',
                    content: prompt.trim()
                }
            ],
            max_tokens:1000
        });
        const answer =response.choices[0].message.content
        res.status(200).json({answer})
    } catch (error) {
        console.error("AI ERROR",error.message);
        res.status(500).json({ message: 'An server failed.' });
    }
}
module.exports={askAI}