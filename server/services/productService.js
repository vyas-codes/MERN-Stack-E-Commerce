const Product = require('../models/Product');
const {redisClient} =require('../config/redis');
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
const createProduct = async(productData, userId) => {
    console.log("Entered services");
    const product = await Product.create({ ...productData, seller: userId });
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
    await product.deleteOne();
    await redisClient.del(PRODUCT_CACHE_KEY);
    await redisClient.del(`product:${productId}`);
    return product;

};
const updateProduct = async(productId,user) => {
    const product = await Product.findById(productId);
    if(!product) return null;
    if(product.seller.toString()!=user.id && user.role!='admin'){
        throw new Error('UNAUTHORIZED');
    }
    if (title !== undefined) product.title = title;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = price;
    if (category !== undefined) product.category = category;
    if (stock !== undefined) product.stock = stock;
    const updatedProduct = await product.save();
    await redisClient.del(PRODUCT_CACHE_KEY);
    await redisClient.del(`product:${productId}`);
    return updateProduct;

};
module.exports = {
    getAllProducts,
    getById,
    createProduct,
    deleteProduct,
    updateProduct,
}
