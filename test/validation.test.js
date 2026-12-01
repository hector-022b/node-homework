
const { userSchema } = require("../validation/userSchema");
const { taskSchema, patchTaskSchema } = require("../validation/taskSchema");

describe("user object validation tests", () => {
  it("1. doesn't permit a trivial password", () => {
    const { error } = userSchema.validate(
      { name: "Bob", email: "bob@sample.com", password: "password" },
      { abortEarly: false },
    );
    expect(
      error.details.find((detail) => detail.context.key == "password"),
    ).toBeDefined();
  });

  it("2. requires an email", () => {
    const { error } = userSchema.validate({ name: "Bob", password: "Str0ng!Pass" });
    expect(error.details.find((detail) => detail.context.key == "email")).toBeDefined();
  });

  it("3. rejects an invalid email", () => {
    const { error } = userSchema.validate(
      { name: "Bob", email: "not-an-email", password: "Str0ng!Pass" },
    );
    expect(error).toBeDefined();
  });

  it("4. requires a password", () => {
    const { error } = userSchema.validate({ name: "Bob", email: "bob@sample.com" });
    expect(error.details.find((detail) => detail.context.key == "password")).toBeDefined();
  });

  it("5. requires a name", () => {
    const { error } = userSchema.validate({ email: "bob@sample.com", password: "Str0ng!Pass" });
    expect(error.details.find((detail) => detail.context.key == "name")).toBeDefined();
  });

  it("6. rejects a name that is too short", () => {
  const { error } = userSchema.validate({
    name: "Bo",
    email: "bob@sample.com",
    password: "Str0ng!Pass",
  });

  expect(
    error.details.find((detail) => detail.context.key == "name"),
  ).toBeDefined();
});

  it("7. accepts valid user data", () => {
    const { error } = userSchema.validate(
      { name: "Bobby", email: "bob@sample.com", password: "Str0ng!Pass" },
    );
    expect(error).toBeFalsy();
  });
});

describe("task object validation tests", () => {
  it("8. requires a task title", () => {
    const { error } = taskSchema.validate({ isCompleted: false });
    expect(error).toBeDefined();
  });

  it("9. validates isCompleted", () => {
    const { error } = taskSchema.validate({ title: "Test task", isCompleted: "yes" });
    expect(error).toBeDefined();
  });

  it("10. defaults isCompleted to false", () => {
    const { value } = taskSchema.validate({ title: "Test task" });
    expect(value.isCompleted).toBe(false);
  });

  it("11. accepts isCompleted as true", () => {
    const { value } = taskSchema.validate({ title: "Test task", isCompleted: true });
    expect(value.isCompleted).toBe(true);
  });

  it("12. patch schema does not require title", () => {
    const { error } = patchTaskSchema.validate({ isCompleted: true });
    expect(error).toBeUndefined();
  });

  it("13. patch schema leaves isCompleted undefined when omitted", () => {
    const { value } = patchTaskSchema.validate({ title: "Updated task" });
    expect(value.isCompleted).toBeUndefined();
  });
});
