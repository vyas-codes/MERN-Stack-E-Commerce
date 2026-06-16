const mongoose= require('mongoose');
const orderSchema = new mongoose.Schema(
{
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        required:true
    },

    items:[
        {
            product:{
                type:mongoose.Schema.Types.ObjectId,
                ref:'Product',
                required:true
            },

            title:{
                type:String,
                required:true
            },

            priceAtPurchase:{
                type:Number,
                required:true
            },

            quantity:{
                type:Number,
                required:true
            }
        }
    ],

    totalAmount:{
        type:Number,
        required:true
    },

    status:{
        type:String,
        enum:[
            'pending',
            'processing',
            'shipped',
            'delivered',
            'cancelled'
        ],
        default:'pending'
    }
},
{
    timestamps:true
}
);
orderSchema.index({
    user:1,
});
module.exports = mongoose.model('Order', orderSchema);