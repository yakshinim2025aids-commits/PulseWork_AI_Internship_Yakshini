import { jest } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { app } from "../server/index.js";
import User from "../server/models/User.js";
import Task from "../server/models/Task.js";

jest.setTimeout(30000);

describe("Tasks API", () => {
  let adminAgent;
  let memberAgent;
  let createdTaskId;

  const adminEmail = `task_admin_${Date.now()}@example.com`;
  const memberEmail = `task_member_${Date.now()}@example.com`;

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: "pulseworks_test",
    });

    await User.deleteMany({});
    await Task.deleteMany({});

    const password = "Password123!";

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      name: "Task Admin",
      email: adminEmail,
      password: hashedPassword,
      role: "admin",
      active: true,
    });

    await User.create({
      name: "Task Member",
      email: memberEmail,
      password: hashedPassword,
      role: "member",
      active: true,
    });

    // Login as admin
    adminAgent = request.agent(app);

    const adminLogin = await adminAgent
      .post("/api/auth/login")
      .send({
        email: adminEmail,
        password,
      });

    expect(adminLogin.statusCode).toBe(200);

    // Login as member
    memberAgent = request.agent(app);

    const memberLogin = await memberAgent
      .post("/api/auth/login")
      .send({
        email: memberEmail,
        password,
      });

    expect(memberLogin.statusCode).toBe(200);
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  test("GET /api/tasks - should return logged-in user's tasks", async () => {
    const response = await memberAgent
      .get("/api/tasks");

    expect(response.statusCode).toBe(200);
    expect(response.body).toHaveProperty("data");
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  test("POST /api/tasks - should create a task", async () => {
    const response = await memberAgent
      .post("/api/tasks")
      .send({
        title: "Jest Test Task",
        description: "Task created during automated testing.",
        assignee: "Task Member",
        priority: "high",
        status: "todo",
        dueDate: "2026-12-20",
      });

    expect(response.statusCode).toBe(201);

    expect(response.body).toHaveProperty("data");

    expect(response.body.data).toHaveProperty("id");

    expect(response.body.data).toHaveProperty(
      "title",
      "Jest Test Task"
    );

    expect(response.body.data).toHaveProperty(
      "priority",
      "high"
    );

    expect(response.body.data).toHaveProperty(
      "status",
      "todo"
    );

    expect(response.body.data).toHaveProperty(
      "createdBy"
    );

    createdTaskId = response.body.data.id;
  });

  test("GET /api/tasks - should return the created task", async () => {
    const response = await memberAgent
      .get("/api/tasks");

    expect(response.statusCode).toBe(200);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: createdTaskId,
          title: "Jest Test Task",
        }),
      ])
    );
  });

  test("PATCH /api/tasks/:id - should update a task", async () => {
    const response = await memberAgent
      .patch(`/api/tasks/${createdTaskId}`)
      .send({
        title: "Updated Jest Task",
        priority: "medium",
      });

    expect(response.statusCode).toBe(200);

    expect(response.body).toHaveProperty("data");

    expect(response.body.data).toHaveProperty(
      "id",
      createdTaskId
    );

    expect(response.body.data).toHaveProperty(
      "title",
      "Updated Jest Task"
    );

    expect(response.body.data).toHaveProperty(
      "priority",
      "medium"
    );
  });

  test("DELETE /api/tasks/:id - should reject member users", async () => {
    const response = await memberAgent
      .delete(`/api/tasks/${createdTaskId}`);

    expect(response.statusCode).toBe(403);
  });

  test("DELETE /api/tasks/:id - should allow admin users", async () => {
    const response = await adminAgent
      .delete(`/api/tasks/${createdTaskId}`);

    expect(response.statusCode).toBe(200);

    expect(response.body).toHaveProperty("data");

    expect(response.body.data).toHaveProperty(
      "id",
      createdTaskId
    );

    const deletedTask = await Task.findById(createdTaskId);

    expect(deletedTask).toBeNull();
  });

  test("GET /api/tasks - should reject unauthenticated requests", async () => {
    const response = await request(app)
      .get("/api/tasks");

    expect(response.statusCode).toBe(401);
  });

  test("PATCH /api/tasks/:id - should reject an invalid task id", async () => {
    const response = await memberAgent
      .patch("/api/tasks/invalid-id")
      .send({
        title: "Invalid ID Test",
      });

    expect(response.statusCode).toBe(400);
  });
});
