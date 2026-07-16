const express= require('express');
const {placeOrder,getAllOrders,getOrderById,adminOrders,updateOrderStatus}=require('../controllers/orderController');
const protect=require('../middlewares/authMiddleware');
const authorize=require('../middlewares/roleMiddleware');
const router=express.Router();
//console.log(updateOrderStatus);
//console.log(typeof updateOrderStatus);
router.get('/all',protect,authorize('admin'),adminOrders);
router.post('/',protect,placeOrder);
router.get('/',protect,getAllOrders);
router.patch(
    '/:id/status',
    protect,
    authorize('admin'),
    updateOrderStatus
);
router.get('/:id',protect,getOrderById);

module.exports=router;