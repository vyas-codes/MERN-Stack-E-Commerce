const Order= require('../models/Order');
const Cart=require('../models/Cart');

const placeOrder = async(req,res) => {
    try{
        //get cart
        console.log('Order control hit');
        const cart= await Cart.findOne({user:req.user.id}).populate({path:'items.product'});
        //validate cart
        if(!cart || cart.items.length==0){
            return res.status(400).json({
                message:'No cart exists/Cart empty. Create/add products to cart'
            });
        }
        //check stock availability
        for(const item of cart.items){
            if(item.quantity > item.product.stock){
                return res.status(400).json({
                    message:`${item.product.title} is out of stock`
                });
            }

        } 
        //calculate bill
        const totalAmount = cart.items.reduce(
            (sum, item) =>
                sum + item.product.price * item.quantity,
            0
        );
        //order snapshot
        const orderItems = cart.items.map(item => ({
            product: item.product._id,
            title: item.product.title,
            priceAtPurchase: item.product.price,
            quantity: item.quantity
        }));
        //create order
        //console.log(Order);
        //console.log(typeof Order);
        const order = await Order.create({
            user: req.user.id,
            items: orderItems,
            totalAmount
        });
        //reduce stock
        for(const item of cart.items){
            item.product.stock-=item.quantity;
            await item.product.save();
        }
        //clear cart
        cart.items= [];
        await cart.save();
        return res.status(200).json({
            message: 'Order placed successfully',
            order
        })
    }catch(err){
        console.error(err);
        res.status(500).json({
            message: 'Something went wrong'
        });
    }
};
const getAllOrders = async(req,res) => {
    try{
        const orders= await Order.find({user:req.user.id});
        if(!orders){
            return res.status(404).json({message:'No orders to show'});
        }
        res.status(200).json({
            orders,
        });
    }catch(err){
        console.error(err);
        res.status(500).json({
            message: 'Something went wrong'
        });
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
module.exports= {
    placeOrder,
    getAllOrders,
    getOrderById,
    adminOrders,
    updateOrderStatus,
};
