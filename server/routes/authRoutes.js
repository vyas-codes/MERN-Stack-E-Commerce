const express=require('express');
const router=express.Router();
const {registerUser,login,refreshAccessToken,logOut}=require('../controllers/authController');
const {redirectToGoogle, googleCallback}=require('../controllers/googleController');
const protect=require('../middlewares/authMiddleware');
const authorize = require('../middlewares/roleMiddleware');
const { validateRequest } = require('../middlewares/validateMiddleware');
const {
    registerSchema,
    loginSchema
} = require('../validators/authValidator');
const {authLimiter}= require('../middlewares/rateLimitMiddleware');

/*router.get('/test', (req,res)=>{
    res.send("Auth route working");
});*/
router.post('/test', (req,res)=>{
    console.log(req.body);

    res.json(req.body);
});
//console.log('Routing it now..')
router.post('/refresh',refreshAccessToken);
router.post('/register',authLimiter,validateRequest(registerSchema),registerUser);
//console.log('The validateRequest is:',validateRequest);
router.post('/login',login);
router.post('/logout',logOut);
router.get('/admin',protect,authorize('admin','seller'),(req,res)=>{
    res.json({message:'Welcome admin'});
});
/*router.get('/me',protect,(req,res)=>{
    console.log(JSON.stringify(req.user.role));
    res.json(req.user);
});
router.get('/test', (req,res)=>{
    res.send('working');
});*/
//console.log("registerUser:", registerUser);
//console.log("login:", login);
router.get('/google/login', redirectToGoogle);

router.get('/google/callback', googleCallback);
module.exports=router;
