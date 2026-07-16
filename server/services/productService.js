const Product = require('../models/Product');
const {redisClient} =require('../config/redis');
const cloudinary=require('../config/cloudinary');
const fs = require('fs/promises');
const PRODUCT_CACHE_KEY="product:all";
const CACHE_TTL=300;
const getAllProducts = async() => {
    const cachedProducts = await redisClient.get(PRODUCT_CACHE_KEY);
    if(cachedProducts){
        console.log("Cache hit");
        return JSON.parse(cachedProducts);
    }
    console.log("Cache miss");
    const products= await Product.find({});
    await redisClient.set(
        PRODUCT_CACHE_KEY,
        JSON.stringify(products),
        {
            EX:CACHE_TTL,
        }
    );
    return products;
};
const getById = async(id) => {
    const cacheKey=`product:${id}`;
    const cachedProduct= await redisClient.get(cacheKey);
    if(cachedProduct){
        console.log("Cache hit");
        return JSON.parse(cachedProduct);
    }
    const product = await Product.findById(id);
    console.log(product)
    if(!product) return null;
    await redisClient.set(
        cacheKey,
        JSON.stringify(product),
        {
            EX:CACHE_TTL,
        }
    );
    return product;
}
const createProduct = async(productData) => {
    console.log("Entered services");
    const localImagePath= productData.image;
    console.log("Local image path is",localImagePath);
    if(localImagePath){
        const uploadImage = await cloudinary.uploader.upload(localImagePath,{
            folder:"ecommerce-products"
        });
        console.log("Upload image is",uploadImage);
        productData.image = {
            url:uploadImage.secure_url,
            publicId:uploadImage.public_id,
        };
    }
    else{
        delete productData.image;
    }

    const product = await Product.create(productData);
    if(localImagePath){
        await fs.unlink(localImagePath);
    }
    console.log(product);
    await redisClient.del(PRODUCT_CACHE_KEY);
    return product;
};
const deleteProduct = async(productId,user) => {
    const product = await Product.findById(productId);
    if(!product) return null;
    if(product.seller.toString()!=user.id && user.role!='admin'){
        throw new Error('UNAUTHORIZED');
    }
    
    if(product.image?.publicId){
        await cloudinary.uploader.destroy(product.image.publicId);
    }
    console.log("Deleted image");
    await product.deleteOne();
    await redisClient.del(PRODUCT_CACHE_KEY);
    await redisClient.del(`product:${productId}`);
    return product;

};
const updateProduct = async (productId, updateData, user) => {

    const product = await Product.findById(productId);

    if (!product) {
        return null;
    }

    if (
        product.seller.toString() !== user.id &&
        user.role !== "admin"
    ) {
        throw new Error("UNAUTHORIZED");
    }

    const {
        title,
        description,
        price,
        category,
        stock,
    } = updateData;

    if (title !== undefined) product.title = title;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = price;
    if (category !== undefined) product.category = category;
    if (stock !== undefined) product.stock = stock;
    const updatedProduct = await product.save();
    await redisClient.del(PRODUCT_CACHE_KEY);
    await redisClient.del(`product:${productId}`);

    return updatedProduct;
};
module.exports = {
    getAllProducts,
    getById,
    createProduct,
    deleteProduct,
    updateProduct,
}
