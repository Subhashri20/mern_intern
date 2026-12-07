require('dotenv').config();
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');

describe("JWT authentication", () => {

    test("should return 401 without token", async () => {
        const res = await request(app)
            .get("/tasks/getTask");

        expect(res.statusCode).toBe(401);
    });

    test("should allow request with valid token", async () => {
        const validToken = jwt.sign(
            { id: "507f1f77bcf86cd799439011" },
            process.env.JWT_SECRET
        );

        const res = await request(app)
            .get("/tasks/getTask")
            .set("Authorization", `Bearer ${validToken}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
    });

});