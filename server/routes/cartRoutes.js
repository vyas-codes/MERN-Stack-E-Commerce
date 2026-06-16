const express=require('express');
const protect=require('../middlewares/authMiddleware');
const {addToCart,viewCart,removeProduct,updateCart,getCartTotal}=require('../controllers/cartController');
const router=express.Router();
router.post('/addToCart',protect,addToCart);
router.get('/',protect,viewCart);
router.delete('/:productId',protect,removeProduct);
router.patch('/',protect,(req,res,next) => {
    console.log('UpdateCart API hit');
    next();
},updateCart);
router.get('/getTotal',protect,getCartTotal);
module.exports=router;