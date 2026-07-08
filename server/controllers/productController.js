const Product=require('../models/Product');
const productService = require('../services/productService')
const createProduct = async(req,res) =>{
    try{
        const productData = {
            ...req.body,
            seller:req.user.id,
            image: req.file ? req.file.path : "",
        };
        console.log("Create product api hit");
        console.log("The file recieved is : ",req.file);
        console.log("The request recieved is : ",req.body);
        const product = await productService.createProduct(productData);
        return res.status(201).json({
            message:'Product entry created successfully',
            product
        });
    }catch(err){
        return res.status(500).json({
            message:'Some error occured',
            error: err.message
        });
    }
};
const getAllProducts = async(req,res) => {
    try{
        const products = await productService.getAllProducts();
        return res.status(200).json({products});

    }catch(err){
        res.status(500).json({
            message:'Something went wrong'
        });
    }
};
const getById =async(req,res) => {
    try{
        const product=await productService.getById(req.params.id);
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

        const updatedProduct = await productService.updateProduct(
            req.params.id,
            req.body,
            req.user
        );

        if (!updatedProduct) {
            return res.status(404).json({
                message: "Product not found",
            });
        }

        return res.status(200).json({
            message: "Product updated successfully",
            product: updatedProduct,
        });

    } catch (err) {

        if (err.message === "UNAUTHORIZED") {
            return res.status(403).json({
                message: "Unauthorized",
            });
        }

        console.error(err);

        return res.status(500).json({
            message: "Something went wrong",
        });
    }
};
const deleteProduct = async (req, res) => {
    try {

        const product = await productService.deleteProduct(
            req.params.id,
            req.user,
        )

        if (!product) {
            return res.status(404).json({
                message: 'Product not found',
            });
        }

        
        await product.deleteOne();

        return res.status(200).json({
            message: 'Product deleted successfully',
        });

    } catch (err) {
        if(err.message=='UNAUTHORIZED'){
            return res.status(403).json({message:'Unauthorized'});
        }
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