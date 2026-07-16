const request = require("supertest");
const app = require("../../app");

const registerUser = async (user = {}) => {

    const defaultUser = {
        name: "Test User",
        email: "test@example.com",
        password: "Password@123",
    };

    return await request(app)
        .post("/api/auth/register")
        .send({
            ...defaultUser,
            ...user,
        });

};

const loginUser = async (credentials = {}) => {

    const defaultCredentials = {
        email: "test@example.com",
        password: "Password@123",
    };

    return await request(app)
        .post("/api/auth/login")
        .send({
            ...defaultCredentials,
            ...credentials,
        });

};

module.exports = {
    registerUser,
    loginUser,
};