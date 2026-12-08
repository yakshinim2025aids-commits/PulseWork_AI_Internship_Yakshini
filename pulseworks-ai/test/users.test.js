import { jest } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { app } from "../server/index.js";
import User from "../server/models/User.js";

jest.setTimeout(30000);

describe("Users API", () => {
  let adminAgent;
  let createdUserId;

  const adminEmail = `admin_${Date.now()}@example.com`;
  const userEmail = `user_${Date.now()}@example.com`;

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: "pulseworks_test",
    });

    await User.deleteMany({});

    const hashedPassword = await bcrypt.hash(
      "AdminPassword123!",
      12
    );

    await User.create({
      name: "Jest Admin",
      email: adminEmail,
      password: hashedPassword,
      role: "admin",
      active: true,
    });

    adminAgent = request.agent(app);

    const loginResponse = await adminAgent
      .post("/api/auth/login")
      .send({
        email: adminEmail,
        password: "AdminPassword123!",
      });

    expect(loginResponse.statusCode).toBe(200);
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  test("GET /api/users - should return all users", async () => {
    const response = await adminAgent
      .get("/api/users");

    expect(response.statusCode).toBe(200);
    expect(response.body).toHaveProperty("data");
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  test("GET /api/users/:id - should return a user", async () => {
    const user = await User.create({
      name: "Get Test User",
      email: `get_${Date.now()}@example.com`,
      password: await bcrypt.hash("Password123!", 12),
      role: "member",
      active: true,
    });

    const response = await adminAgent
      .get(`/api/users/${user._id}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.data).toHaveProperty(
      "id",
      user._id.toString()
    );
    expect(response.body.data).toHaveProperty(
      "name",
      "Get Test User"
    );
  });

  test("POST /api/users - should create a new user", async () => {
    const response = await adminAgent
      .post("/api/users")
      .send({
        name: "Created Test User",
        email: userEmail,
        password: "Password123!",
        role: "member",
        active: true,
      });

    expect(response.statusCode).toBe(201);

    expect(response.body).toHaveProperty("data");
    expect(response.body.data).toHaveProperty("id");
    expect(response.body.data).toHaveProperty(
      "name",
      "Created Test User"
    );
    expect(response.body.data).toHaveProperty(
      "email",
      userEmail
    );
    expect(response.body.data).toHaveProperty(
      "role",
      "member"
    );

    expect(response.body.data).not.toHaveProperty("password");

    createdUserId = response.body.data.id;
  });

  test("PATCH /api/users/:id - should update a user", async () => {
    const response = await adminAgent
      .patch(`/api/users/${createdUserId}`)
      .send({
        name: "Updated Test User",
        role: "admin",
      });

    expect(response.statusCode).toBe(200);

    expect(response.body).toHaveProperty("data");
    expect(response.body.data).toHaveProperty(
      "id",
      createdUserId
    );
    expect(response.body.data).toHaveProperty(
      "name",
      "Updated Test User"
    );
    expect(response.body.data).toHaveProperty(
      "role",
      "admin"
    );
  });

  test("DELETE /api/users/:id - should delete a user", async () => {
    const response = await adminAgent
      .delete(`/api/users/${createdUserId}`);

    expect(response.statusCode).toBe(200);

    expect(response.body).toHaveProperty("data");
    expect(response.body.data).toHaveProperty(
      "id",
      createdUserId
    );

    const deletedUser = await User.findById(createdUserId);

    expect(deletedUser).toBeNull();
  });

  test("GET /api/users/:id - should reject an invalid user id", async () => {
    const response = await adminAgent
      .get("/api/users/invalid-id");

    expect(response.statusCode).toBe(400);
  });

  test("GET /api/users - should reject unauthenticated requests", async () => {
    const response = await request(app)
      .get("/api/users");

    expect(response.statusCode).toBe(401);
  });
});