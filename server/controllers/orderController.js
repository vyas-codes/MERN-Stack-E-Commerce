const mongoose = require('mongoose');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const placeOrder = async (req,res) => {
    //mongodb creates a dedicated islolation for this connection(opens a private sandbox)
    const session=  await mongoose.startSession();
    try{
        let order;
        //handles low level handling for starting transaction,monitors codes  writes to db
        await session.withTransaction(async()=> {
            console.log("Order controller hit");
            const cart= await Cart.findOne({user:req.user.id}).populate({path:'items.product'})
            .session(session);//writes the changes to the sandbox
            if(!cart || cart.items.length==0){
                throw new Error('CART_EMPTY');
            }
            for(const item of cart.items){
                if(item.quantity > item.product.stock){
                    throw new Error(`STOCK_SHORTAGE:${item.product.title}`);
                }
            }
            /*const updatedProduct = await Product.findOneAndUpdate(
    {
        _id: item.product._id,
        stock: { $gte: item.quantity }
    },
    {
        $inc: {
            stock: -item.quantity 
        }
    },the combination of stock check and decrement operation is performed in the same atomic 
    operation, so there is no read-write or write-write
    {
        new: true,
        session
    }
);*/

if (!updatedProduct) {
    throw new Error(`STOCK_SHORTAGE:${item.product.title}`);
}
            const totalAmount = cart.items.reduce(
                (sum, item) => sum + item.product.price * item.quantity,
                0
            );
            const orderItems = cart.items.map(item => ({
                product: item.product._id,
                title: item.product.title,
                priceAtPurchase: item.product.price,
                quantity: item.quantity
            }));
            const createdOrders = await Order.create(
                [{user:req.user.id,items:orderItems,totalAmount}],
                {session}
            );//create expects an array
            order=createdOrders[0];//fetches the product/item detail createdOrders[1] is session info
            for(const item of cart.items){
                item.product.stock-=item.quantity;
                await item.product.save({session});
            }
            cart.items=[];
            await cart.save({session});
        });//when the exec reaches here,i.e. completed success,commit message sent to mongodb/
        //written to the disc instantly
        return res.status(200).json({
            message:'Order placed successfully',
            order
        })
    }catch(err){
        if (err.message === 'CART_EMPTY') {
            return res.status(400).json({ message: 'No cart exists/Cart empty.' });
        }
        if (err.message.startsWith('STOCK_SHORTAGE:')) {
            const title = err.message.split(':')[1];
            return res.status(400).json({ message: `${title} is out of stock` });
        }

        console.error('Transaction Aborted! Database rolled back safely.', err);
        return res.status(500).json({ message: 'Something went wrong' });
    }finally{
        await session.endSession();
    } 
}

const getOrderById = async (req, res) => {
    try {

        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }

        if (
            order.user.toString() !== req.user.id &&
            req.user.role !== 'admin'
        ) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        return res.status(200).json({
            order
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: 'Something went wrong'
        });
    }
};
const adminOrders = async (req, res) => {
    try {

        console.log('Entered admin orders controller');

        const orders = await Order.find({});

        return res.status(200).json({
            orders,
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: 'Something went wrong'
        });
    }
};
const updateOrderStatus = async (req, res) => {
    try {

        const { status } = req.body;

        const validStatuses = [
            'pending',
            'processing',
            'shipped',
            'delivered',
            'cancelled'
        ];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Invalid order status'
            });
        }

        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }

        order.status = status;

        await order.save();

        return res.status(200).json({
            message: 'Order status updated successfully',
            order
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: 'Something went wrong'
        });
    }
};
const getAllOrders = async(req,res) => {
    try{
        const orders = await Order.find({});
        return res.status(200).json({orders});
    }catch(err){
        console.log(err);
        return res.status(500).json({message:'Something went wrong'});
    }
}
module.exports= {
    placeOrder,
    getAllOrders,
    getOrderById,
    adminOrders,
    updateOrderStatus,
};
