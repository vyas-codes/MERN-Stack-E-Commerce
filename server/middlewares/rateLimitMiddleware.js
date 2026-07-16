const rateLimit = require('express-rate-limit');
const authLimiter = rateLimit({
    windowMs: 15*60*1000,
    max:5,
    standardHeaders:true, //rate limit- limit : max requests, allowed within window,rateLimitRemaining:remainging requests, rateLimitReset: remaining time for reset
    legacyHeaders:false,
    message: {
        success:false,
        message: 'Too many login attempts,try later'
    }
});
module.exports={authLimiter};