import { jest } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import { app } from "../server/index.js";

jest.setTimeout(30000);


describe("Auth API", () => {
  const uniqueEmail = `jest_${Date.now()}@example.com`;

  const user = {
    name: "Jest Test User",
    email: uniqueEmail,
    password: "TestPassword123!",
  };

  beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: "pulseworks_test",
  });
});

  afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

  test("POST /api/auth/register - should register a new user", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(user);

    expect(response.statusCode).toBe(201);

    expect(response.body).toHaveProperty("data");
    expect(response.body.data).toHaveProperty("user");
    expect(response.body.data.user).toHaveProperty("id");
    expect(response.body.data.user).toHaveProperty(
      "email",
      uniqueEmail
    );
    expect(response.body.data.user).toHaveProperty(
      "role",
      "member"
    );
  });

  test("POST /api/auth/register - should reject duplicate email", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(user);

    expect(response.statusCode).toBe(409);
  });

  test("POST /api/auth/register - should reject invalid email", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Invalid Email User",
        email: "not-an-email",
        password: "TestPassword123!",
      });

    expect(response.statusCode).toBe(400);
  });

  test("POST /api/auth/login - should login with valid credentials", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: user.email,
        password: user.password,
      });

    expect(response.statusCode).toBe(200);

    expect(response.body).toHaveProperty("data");
    expect(response.body.data).toHaveProperty("user");
    expect(response.body.data.user).toHaveProperty(
      "email",
      user.email
    );

    expect(response.headers["set-cookie"]).toBeDefined();
  });

  test("POST /api/auth/login - should reject incorrect password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: user.email,
        password: "WrongPassword123!",
      });

    expect(response.statusCode).toBe(401);
  });

  test("GET /api/auth/me - should reject unauthenticated request", async () => {
    const response = await request(app)
      .get("/api/auth/me");

    expect(response.statusCode).toBe(401);
  });

  test("GET /api/auth/me - should return authenticated user", async () => {
    const agent = request.agent(app);

    await agent
      .post("/api/auth/login")
      .send({
        email: user.email,
        password: user.password,
      });

    const response = await agent.get("/api/auth/me");

    expect(response.statusCode).toBe(200);

    expect(response.body).toHaveProperty("data");
    expect(response.body.data).toHaveProperty("user");
    expect(response.body.data.user).toHaveProperty(
      "email",
      user.email
    );
  });

  test("POST /api/auth/logout - should logout successfully", async () => {
    const agent = request.agent(app);

    await agent
      .post("/api/auth/login")
      .send({
        email: user.email,
        password: user.password,
      });

    const response = await agent.post("/api/auth/logout");

    expect(response.statusCode).toBe(200);
    expect(response.body).toHaveProperty("data");
    expect(response.body.data).toHaveProperty(
      "message",
      "Logout successful."
    );
  });
});