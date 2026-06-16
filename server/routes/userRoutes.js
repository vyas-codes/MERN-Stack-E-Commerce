const express=require('express');
const{
    getAllUsers,
    getUser,
    updateRole,
}=require('../controllers/userController');
const protect=require('../middlewares/authMiddleware');
const authorize=require('../middlewares/roleMiddleware');
const router=express.Router();
const testUser= async (req,res) => {
    res.json({
        message:'User router hit successful'
    });
};
router.get('/test',testUser);
router.get('/getAll',protect,authorize('admin'),getAllUsers);
router.get('/:id',protect,authorize('admin'),getUser);
router.patch('/update/:id',protect,authorize('admin'),updateRole);
module.exports=router;