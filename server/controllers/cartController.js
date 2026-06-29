const Cart = require('../models/Cart');
const Product = require('../models/Product');

const addToCart = async (req, res) => {
    try {
        
        const { productId, quantity } = req.body;

        // Check product exists
        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                message: 'Product not found',
            });
        }

        // Find user's cart
        let cart = await Cart.findOne({
            user: req.user.id,
        });

        // ----------------------------
        // CASE 1: Cart doesn't exist
        // ----------------------------
        if (!cart) {

            cart = await Cart.create({
                user: req.user.id,
                items: [
                    {
                        product: productId,
                        quantity,
                    },
                ],
            });

            return res.status(201).json({
                message: 'Cart created and product added',
                cart,
            });
        }

        // ----------------------------
        // CASE 2: Product already exists
        // ----------------------------
        const existingItem = cart.items.find(
            item => item.product.toString() === productId
        );

        if (existingItem) {

            existingItem.quantity += quantity;

            await cart.save();

            return res.status(200).json({
                message: 'Product quantity updated',
                cart,
            });
        }

        // ----------------------------
        // CASE 3: Product not in cart
        // ----------------------------
        cart.items.push({
            product: productId,
            quantity,
        });

        await cart.save();

        return res.status(200).json({
            message: 'Product added to cart',
            cart,
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: 'Something went wrong',
        });
    }
};
const viewCart = async (req, res) => {
    try {
        console.log('viewCart API hit');
        const cart = await Cart.findOne({
            user: req.user.id
        }).populate({
            path: 'items.product',
            select: 'title description price stock category'
        });
        /* Something like a join, the cart schema stores just Product_id and quantity
        other info is stored in product.js, so we use populate to fetch from the path,other 
        details*/

        if (!cart) {
            return res.status(404).json({
                message: 'Cart not found'
            });
        }

        return res.status(200).json({
            cart
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: 'Something went wrong'
        });
    }
};
const removeProduct = async(req,res) => {
    try{
        console.log('delete API hit');
        const pid=req.params.productId;
        const cart= await Cart.findOne({user:req.user.id});
        if(!cart){
            return res.status(404).json({message:'User cart not found'});
        }
        const orginalLength=cart.items.length;
        console.log("PID from URL:", pid);

    cart.items.forEach(item => {
        console.log("Cart Product:", item.product.toString());
    });
        cart.items= cart.items.filter(
            (item)=> item.product.toString()!=pid
        );
        console.log('Old length',orginalLength);
        console.log('New length',cart.items.length);
        if(cart.items.length==orginalLength){
            return res.status(404).json({ message: "Product not found in cart" });
        }
        
        await cart.save();
        return res.status(200).json({
            message: "Product removed from cart successfully",
            cart
        });

    }catch(err){
        console.error(err);

        return res.status(500).json({
            message: 'Something went wrong'
        });
    }
};
const updateCart = async (req, res) => {
    try {

        const { productId, quantity } = req.body;
        console.log("Request Body:", req.body);
        console.log("Product ID:", productId);
        console.log("Quantity:", quantity);
        const cart = await Cart.findOne({
            user: req.user.id
        });

        if (!cart) {
            return res.status(404).json({
                message: 'Cart not found'
            });
        }

        const existingItem = cart.items.find(
            item => item.product.toString() === productId
        );
        
        if (!existingItem) {
            return res.status(404).json({
                message: 'Product not found in cart'
            });
        }

        if (quantity < 1) {
            return res.status(400).json({
                message: 'Quantity must be at least 1'
            });
        }

        existingItem.quantity = quantity;

        await cart.save();

        return res.status(200).json({
            message: 'Cart updated successfully',
            cart
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: 'Something went wrong'
        });
    }
};
const getCartTotal = async (req, res) => {
    try {

        const cart = await Cart.findOne({
            user: req.user.id
        }).populate({
            path: 'items.product',
            select: 'title price'
        });

        if (!cart) {
            return res.status(404).json({
                message: 'Cart not found'
            });
        }

        const total = cart.items.reduce(
            (sum, item) =>
                sum + item.product.price * item.quantity,
            0
        );

        return res.status(200).json({
            cart,
            totalBill: total
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: 'Something went wrong'
        });
    }
};
module.exports = {
    addToCart,
    viewCart,
    removeProduct,
    updateCart,
    getCartTotal,
};