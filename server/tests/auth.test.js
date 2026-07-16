const {
    registerUser,
    loginUser,
} = require("./helpers/authHelper");

describe("Authentication APIs", () => {

    describe("Signup API", () => {

        test("Should register a new user successfully", async () => {

            const res = await registerUser();

            expect(res.statusCode).toBe(201);

            expect(res.body.message)
                .toBe("User registration successful");

            expect(res.body.user).toBeDefined();

            expect(res.body.user.name).toBeDefined();

            expect(res.body.user.email)
                .toBe("test@example.com");

            expect(res.body.user.password)
                .toBeUndefined();

        });

        test("Should not allow duplicate email registration", async () => {

            await registerUser({
                email: "duplicate@test.com",
            });

            const res = await registerUser({
                email: "duplicate@test.com",
            });

            expect(res.statusCode).toBe(400);

            expect(res.body.message)
                .toBe("User already exists");

        });

    });

    describe("Login API", () => {

        test("Should login successfully", async () => {

            await registerUser();

            const res = await loginUser();
            console.log(res.body);
            expect(res.statusCode).toBe(200);

            expect(res.body.message)
                .toBe("Login successful");

            expect(res.body.accessToken)
                .toBeDefined();

            expect(typeof res.body.accessToken)
                .toBe("string");

            expect(res.headers["set-cookie"])
                .toBeDefined();

        });

        test("Should reject incorrect password", async () => {

            await registerUser();

            const res = await loginUser({
                password: "WrongPassword123",
            });

            expect(res.statusCode).toBe(400);

            expect(res.body.message)
                .toBe("Incorrect password");

        });

        test("Should reject login for non-existing user", async () => {

            const res = await loginUser({
                email: "nouser@test.com",
            });

            expect(res.statusCode).toBe(404);

            expect(res.body.message)
                .toBe("User not found");

        });

    });

});