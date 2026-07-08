const express=require('express');
const{
    createProduct,
    getAllProducts,
    getById,
    updateProduct,
    deleteProduct,
}=require('../controllers/productController');
const protect = require('../middlewares/authMiddleware');
const authorize = require('../middlewares/roleMiddleware');
const upload = require('../middlewares/uploadMiddleware');
const router=express.Router();
router.post('/create',protect,authorize('seller','admin'),upload.single("image"),createProduct);
router.get('/getAll',protect,authorize('seller','admin','user'),getAllProducts);
router.get('/:id',protect,authorize('seller','admin'),getById);
router.patch('/:id',protect,authorize('seller','admin'),updateProduct);
router.delete('/:id',protect,authorize('seller','admin'),deleteProduct);
/*router.get('/getAll',getAllProducts);
router.get('/:id',getById);*/
module.exports=router;
