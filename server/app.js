const express = require("express");
const cors = require("cors");
const corsOptions = require("./config/corsOptions");
const mongoSanitize = require("express-mongo-sanitize");
const cookieParser = require("cookie-parser");

const { redisClient } = require("./config/redis");

const app = express();
const router = express.Router();

app.use(cors(corsOptions));
app.use(express.json());
//app.use(mongoSanitize());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const authRoutes = require("./routes/authRoutes");
//console.log(authRoutes);

router.get("/corsTest", (req, res) => {
    res.json({ message: "CORS working" });
});

app.use("/api/test", router);

router.get("/test-cookie", (req, res) => {

    res.cookie(
        "test",
        "hello",
        {
            httpOnly: true,
        }
    );

    res.json({
        message: "Cookie sent",
    });

});

/*app.post('/api/login',(req,res) => {
    const token= "your_generated_jwt_token";
    res.cookie('accessToken',token,{
        httpOnly:true,
        sameSite:'lax',
        maxAge=15*60*1000
    })
    return res.status(200).json({message:'Logged in successfully'});
})*/

app.get("/redis-test", async (req, res) => {

    await redisClient.set("name", "Chinmay");

    const value = await redisClient.get("name");

    res.json(value);

});

app.use("/api/auth", authRoutes);
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/carts", require("./routes/cartRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
//app.use('/api/google',require('./routes/googleRoutes'));
console.log("Hotloading?");
app.get("/", (req, res) => {
    res.send("Backend API is running");
});

module.exports = app;