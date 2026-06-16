const {redirectToGoogle, googleCallback}=require('../controllers/googleController');
const express=require('express');
const router= express.Router();
router.get('/test',(req,res)=>{
    res.send('google route working');
});
router.get('/login',redirectToGoogle);
router.get('/callback',googleCallback);
router.get('/google/callback',(req,res)=>{
    console.log("AUTH CALLBACK HIT");
    res.send("Auth callback hit");
});
module.exports=router;