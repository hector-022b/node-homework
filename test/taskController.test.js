
require("dotenv").config();
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

const prisma = require("../db/prisma");
const { create, index, show, update, deleteTask } = require("../controllers/taskController");
const httpMocks = require("node-mocks-http");
const waitForRouteHandlerCompletion = require("./waitForRouteHandlerCompletion");
const EventEmitter = require("events");

let user1;
let user2;
let saveRes;
let saveData;
let saveTaskId;

beforeAll(async () => {
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();

  user1 = await prisma.user.create({
    data: {
      name: "Bob",
      email: "bob@sample.com",
      hashedPassword: "nonsense",
    },
  });

  user2 = await prisma.user.create({
    data: {
      name: "Alice",
      email: "alice@sample.com",
      hashedPassword: "nonsense",
    },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("task controller tests", () => {
  it("14. cant create a task without a user id", async () => {
  expect.assertions(1);

  const req = httpMocks.createRequest({
    method: "POST",
    body: { title: "first task" },
  });

  saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });

  try {
    await waitForRouteHandlerCompletion(create, req, saveRes);
  } catch (e) {
    expect(e.name).toBe("TypeError");
  }
});

  it("15. create with bogus user throws Prisma error", async () => {
    expect.assertions(1);
    const req = httpMocks.createRequest({
      user: { id: 999999 },
      body: { title: "Test task" },
    });
    const res = httpMocks.createResponse();
    try {
      await waitForRouteHandlerCompletion(create, req, res);
    } catch (error) {
      expect(error.name).toBe("PrismaClientKnownRequestError");
    }
  });

  it("16. create task returns 201", async () => {
    const req = httpMocks.createRequest({
      user: { id: user1.id },
      body: { title: "Test task", isCompleted: false },
    });
    const res = httpMocks.createResponse();
    await waitForRouteHandlerCompletion(create, req, res);
    saveRes = res;
    saveData = res._getJSONData();
    saveTaskId = saveData.id;
    expect(res.statusCode).toBe(201);
  });

  it("17. created task has expected title", () => {
    expect(saveData.title).toBe("Test task");
  });

  it("18. created task has expected completion status", () => {
    expect(saveData.isCompleted).toBe(false);
  });

  it("19. task response does not expose userId", () => {
    expect(saveData.userId).toBeUndefined();
  });

  it("20. index without a user throws TypeError", async () => {
    expect.assertions(1);
    const req = httpMocks.createRequest();
    const res = httpMocks.createResponse();
    try {
      await waitForRouteHandlerCompletion(index, req, res);
    } catch (error) {
      expect(error.name).toBe("TypeError");
    }
  });

  it("21. index for user1 returns 200", async () => {
    const req = httpMocks.createRequest({ user: { id: user1.id } });
    const res = httpMocks.createResponse();
    await waitForRouteHandlerCompletion(index, req, res);
    saveRes = res;
    expect(res.statusCode).toBe(200);
  });

  it("22. user1 task list has one task", () => {
    expect(saveRes._getJSONData().tasks.length).toBe(1);
  });

  it("23. user1 task list contains expected title", () => {
    expect(saveRes._getJSONData().tasks[0].title).toBe("Test task");
  });

  it("24. user1 task list does not expose userId", () => {
    expect(saveRes._getJSONData().tasks[0].userId).toBeUndefined();
  });

  it("25. user2 task list returns 404", async () => {
    const req = httpMocks.createRequest({ user: { id: user2.id } });
    const res = httpMocks.createResponse();
    await waitForRouteHandlerCompletion(index, req, res);
    expect(res.statusCode).toBe(404);
  });

  it("26. user1 can show their task", async () => {
    const req = httpMocks.createRequest({
      user: { id: user1.id },
      params: { id: saveTaskId.toString() },
    });
    const res = httpMocks.createResponse();
    await waitForRouteHandlerCompletion(show, req, res);
    expect(res.statusCode).toBe(200);
  });

  it("27. user2 cannot show user1 task", async () => {
    const req = httpMocks.createRequest({
      user: { id: user2.id },
      params: { id: saveTaskId.toString() },
    });
    const res = httpMocks.createResponse();
    await waitForRouteHandlerCompletion(show, req, res);
    expect(res.statusCode).toBe(404);
  });

  it("28. user1 can set their task to isCompleted true", async () => {
  const req = httpMocks.createRequest({
    method: "PATCH",
    body: { isCompleted: true },
  });

  req.user = { id: user1.id };
  req.params = { id: saveTaskId.toString() };

  saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });

  await waitForRouteHandlerCompletion(update, req, saveRes);

  expect(saveRes._getJSONData().isCompleted).toBe(true);
});

  it("29. user2 cannot update user1 task", async () => {
    const req = httpMocks.createRequest({
      user: { id: user2.id },
      params: { id: saveTaskId.toString() },
      body: { isCompleted: false },
    });
    const res = httpMocks.createResponse();
    await waitForRouteHandlerCompletion(update, req, res);
    expect(res.statusCode).toBe(404);
  });

  it("30. user2 cannot delete user1 task", async () => {
    const req = httpMocks.createRequest({
      user: { id: user2.id },
      params: { id: saveTaskId.toString() },
    });
    const res = httpMocks.createResponse();
    await waitForRouteHandlerCompletion(deleteTask, req, res);
    expect(res.statusCode).toBe(404);
  });

  it("31. user1 can delete their task", async () => {
    const req = httpMocks.createRequest({
      user: { id: user1.id },
      params: { id: saveTaskId.toString() },
    });
    const res = httpMocks.createResponse();
    await waitForRouteHandlerCompletion(deleteTask, req, res);
    expect(res.statusCode).toBe(200);
  });

  it("32. user1 task list is empty after deletion", async () => {
    const req = httpMocks.createRequest({ user: { id: user1.id } });
    const res = httpMocks.createResponse();
    await waitForRouteHandlerCompletion(index, req, res);
    expect(res.statusCode).toBe(404);
  });
});
