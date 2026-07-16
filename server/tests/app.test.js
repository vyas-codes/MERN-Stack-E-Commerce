const request = require("supertest");
const app= require('../app');
//Jest is like the main server running the whole testing
/*Workflow: Jest reads the file and hits describe(synchronous callback)
Inside it finds asynchronous test. Test callback pauses at await where supertest sends mock req
Express sends the response,which is compared with the expected block */
describe("Application Routes", () => {//(description,callback), callback: group header, it runs the test    
    test("GET / should return backend running message ",async () =>{
        const res= await request(app).get("/");
        expect(res.statusCode).toBe(200);
        expect(res.text).toBe("Backend API is running");
    });
});