const Product=require('../models/Product');

const createProduct = async(req,res) =>{
    try{
        const {title,description,price,category,stock}=req.body;
        const product= await Product.create({
            title,
            description,
            price,
            category,
            stock,
            seller:req.user.id
        });
        res.status(201).json({
            message:'Product entry created successfully',
            product
        });
    }catch(err){
        res.status(500).json({
            message:'Some error occured'
        });
    }
};
const getAllProducts = async(req,res) => {
    try{
        const products = await Product.find({});

        res.status(200).json({
            products,
        });

    }catch(err){
        res.status(500).json({
            message:'Something went wrong'
        });
    }
};
const getById =async(req,res) => {
    try{
        const product=await Product.findById(req.params.id);
        if(!product){
            return res.status(404).json({
                message:'Product not found'
            });
        }
        res.status(200).json({
            product,
        });
    }catch(err){
        console.error(err);
        res.status(500).json({
            message:'Something went wrong'
        });
    }
};
const updateProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: 'Product not found',
            });
        }

        console.log('Product seller',product.seller);
        console.log('Product seller string',product.seller.toString());
        console.log('Logged in user',req.user.id);
        console.log('Role',req.user.role);
        if (
            product.seller.toString() !== req.user.id &&
            req.user.role !== 'admin'
        ) {
            return res.status(403).json({
                message: 'Forbidden to access this resource',
            });
        }

        const {
            title,
            description,
            price,
            category,
            stock,
        } = req.body;

        if (title !== undefined) product.title = title;
        if (description !== undefined) product.description = description;
        if (price !== undefined) product.price = price;
        if (category !== undefined) product.category = category;
        if (stock !== undefined) product.stock = stock;

        const updatedProduct = await product.save();

        return res.status(200).json({
            message: 'Product updated successfully',
            product: updatedProduct,
        });

    } catch (err) {
        console.error(err);

        return res.status(500).json({
            message: 'Something went wrong',
        });
    }
};
const deleteProduct = async (req, res) => {
    try {

        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: 'Product not found',
            });
        }

        if (
            product.seller.toString() !== req.user.id &&
            req.user.role !== 'admin'//check weather the loggedin seller is prod owner or the admin
        ) {
            return res.status(403).json({
                message: 'Unauthorized',
            });
        }

        await product.deleteOne();

        return res.status(200).json({
            message: 'Product deleted successfully',
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: 'Something went wrong',
        });
    }
};
module.exports={
    createProduct,
    getAllProducts,
    getById,
    updateProduct,
    deleteProduct
};