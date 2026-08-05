const mongoose = require('mongoose');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product=require('../models/Product');
const placeOrder = async (req, res) => {
  const session = await mongoose.startSession();
  try {
    let order;

    await session.withTransaction(async () => {
      console.log("Order controller hit");

      // 1. Fetch Cart
      const cart = await Cart.findOne({ user: req.user.id })
        .populate({ path: "items.product" })
        .session(session);

      if (!cart || cart.items.length === 0) {
        throw new Error("CART_EMPTY");
      }

      // 2. Atomic Stock Update & Deduction in one step
      for (const item of cart.items) {
        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: item.product._id,
            stock: { $gte: item.quantity }, // Guarantees sufficient stock at execution time
          },
          {
            $inc: { stock: -item.quantity }, // Atomically decrements stock
          },
          { new: true, session }
        );

        // If updatedProduct is null, stock was insufficient or product vanished mid-request
        if (!updatedProduct) {
          throw new Error(`STOCK_SHORTAGE:${item.product.title}`);
        }
      }

      // 3. Calculate Total & Format Items
      const totalAmount = cart.items.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
      );

      const orderItems = cart.items.map((item) => ({
        product: item.product._id,
        title: item.product.title,
        priceAtPurchase: item.product.price,
        quantity: item.quantity,
      }));

      // 4. Create Order Document
      const createdOrders = await Order.create(
        [{ user: req.user.id, items: orderItems, totalAmount }],
        { session }
      );
      order = createdOrders[0];

      // 5. Clear User Cart
      cart.items = [];
      await cart.save({ session });
    });

    return res.status(200).json({
      message: "Order placed successfully",
      order,
    });
  } catch (err) {
    if (err.message === "CART_EMPTY") {
      return res.status(400).json({ message: "No cart exists/Cart empty." });
    }
    if (err.message.startsWith("STOCK_SHORTAGE:")) {
      const title = err.message.split(":")[1];
      return res.status(400).json({ message: `${title} is out of stock` });
    }

    console.error("Transaction Aborted! Database rolled back safely.", err);
    return res.status(500).json({ message: "Something went wrong" });
  } finally {
    await session.endSession();
  }
};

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
