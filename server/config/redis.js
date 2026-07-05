const {createClient} = require('redis');
const redisClient =  createClient({
    url:process.env.REDIS_URL
});
redisClient.on('connect' ,() => { //fires up when client successfully establishes redis connection
    console.log('Redis Connected');
});
/* persistent background listner to catch any runtime errors or connection drops*/
redisClient.on('error',(err) => { 
    console.error(err);
})
const connectRedis = async () => { /*connectRedis initiates the to connectection bridge b/w 
                                    express and redis. once the connection is established, this
                                    async function resolves and finishes exec.*/
    try{
        await redisClient.connect();
    }catch(err){
        console.log('Redis connection failed',err);
    }
};
module.exports = {
    redisClient,
    connectRedis,
};