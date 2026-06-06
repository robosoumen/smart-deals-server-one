const express = require('express');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config()
const jwt = require('jsonwebtoken');
const cors = require('cors');
const app = express();
const admin = require("firebase-admin");
const port = process.env.PORT || 3000

const serviceAccount = require("./smart-deals-firebase-adminsdk.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

// middleware
app.use(cors());
app.use(express.json());

const logged = (req, res, next) => {
    console.log('logging Information');
    next()
}

const verifyFireBaseToken = async(req, res, next) => {
    console.log('in the another token', req.headers.authorization);
    if(!req.headers.authorization){
        return res.status(401).send({message:'unauthorized access'})
    }
    const token = req.headers.authorization.split(' ')[1]
    if(!token){
        return res.status(401).send({message:'unauthorized access'})
    }

    try{
        const userInfo = await admin.auth().verifyIdToken(token);
        req.token_email=userInfo.email;
        console.log('after validation', userInfo);
        next();
    }
    catch{
         return res.status(401).send({message:'unauthorized access'})
    }
}

const verifyJWTToken = (req, res, next) => {
    
    const authorization = req.headers.authorization;
    if(!authorization){
        return res.status(401).send({message: 'unauthorized access'})
    }
    const token = authorization.split(' ')[1];
    if(!token){
        return res.status(401).send({message: 'Unauthorized Access'})
    }
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if(err) {
            return res.status(401).send({message: 'unauthorized access'})
        }
        console.log('after decoded', decoded);
        req.token_email = decoded.email
        next();
    })
   
}



const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.kbxs8tk.mongodb.net/?appName=Cluster0`;

app.get('/', (req, res) => {
    console.log('my first node server hello soumen valo acho')
})

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run () {
    try{
        await client.connect()

        const myDB = client.db('MyNewDB');
        const productCollections = myDB.collection('products');
        const bidsCollections = myDB.collection('bids');
        const usersCollections = myDB.collection('users');

        // JWT Related API
        app.post('/getToken', (req, res) => {
            const loggedUser = req.body;
            const token = jwt.sign(loggedUser, process.env.JWT_SECRET, {expiresIn: '1h'})
            res.send({token: token})
        })


        app.post('/users', async(req, res) => {
            const newUser = req.body;

            const email = newUser.email;
            const query = {email : email};
            const existingUser = await usersCollections.findOne(query);

            if(existingUser){
                res.send({message: 'users already exist'})
            }else{
                  const result = await usersCollections.insertOne(newUser)
            res.send(result)
            }
        })

        app.post('/product', async(req, res) => {
            const newProduct = req.body;
            const result = await productCollections.insertOne(newProduct);
            res.send(result);
        })

        app.delete('/product/:id', async(req, res) =>{
            const id = req.params.id;
            const query = {_id : new ObjectId(id)};
            const result = await productCollections.deleteOne(query);
            res.send(result)
        })

        app.patch('/product/:id', async(req, res) => {
            const id = req.params.id;
            const updatedProduct = req.body;
            const query = {
                _id : new ObjectId(id)
            };
            const update = {
                $set : {
                    name : updatedProduct.name,
                    price: updatedProduct.price,
                }
            }
            const result = await productCollections.updateOne(query, update);
            res.send(result)
        })

        app.get('/products', async(req, res) => {
            const itsSort = {price_min:1}
            // const cursor = productCollections.find().sort(itsSort).skip(3).limit(5).project({_id:0,category:2}); 
            
            console.log(req.query)
            const email = req.query.email;
            const query = {};
            if(email){
                query.email = email;
            }
            const cursor = productCollections.find(query);
            const result = await cursor.toArray();
            res.send(result)
        })

        app.get('/recent-products', async(req, res) => {
            const cursor = productCollections.find().sort({price_max:-1}).limit(6);
            const result = await cursor.toArray();
            res.send(result)
        })

        app.get('/products/:id', async(req, res) => {
            const id = req.params.id;
            const query = {_id : id};
            console.log('query',query)
            const result = await productCollections.findOne(query);
            console.log(result)
            res.send(result);
        })

        app.get('/bids',verifyJWTToken, async(req, res) => {
          
            const email = req.query.email;
            const query = {};
            if(email){
                query.buyer_email = email
            }
            
            // verify user have access to see this data
            if(email !== req.token_email){
                return res.status(403).send({message: 'forbidden access'})
            }

            const cursor = bidsCollections.find(query)
            const result = await cursor.toArray();
            res.send(result)
        })

        // bids related api with firebase token verify
        // app.get('/bids',logged,verifyFireBaseToken,async(req,res)=> {

        //     console.log('token is', req)

        //     const email = req.query.email;
        //     const query = {};
        //     if(email){
        //         if(email !== req.token_email){
        //             return res.status(403).send({message:'forbidden access'})
        //         }
        //         query.buyer_email = email
        //     }

        //     const cursor = bidsCollections.find();
        //     const result = await cursor.toArray();
        //     res.send(result)
        // })

        // How Many Bids In a Single Products
        app.get('/products/bids/:bidProductId',verifyFireBaseToken, async(req, res) => {
            const bidsProductId = req.params.bidProductId;
            const query = {product:bidsProductId};
            const cursor = bidsCollections.find(query).sort({bid_price:-1});
            const result = await cursor.toArray();
            res.send(result);
        })

        // app.get('/bids', async(req, res) => {

        //     const query = {};
        //     if(query.email){
        //         query.buyer_email = email;
        //     }

        //     const cursor = bidsCollections.find(query);
        //     const result = await cursor.toArray();
        //     res.send(result)
        // })

        app.post('/bids',async(req, res) => {
            const newBid = req.body;
            const result = await bidsCollections.insertOne(newBid);
            res.send(result)
        })

        app.delete('/bids/:id', async(req, res) => {
            const idd = req.params.id;
            const query = { _id : new ObjectId(idd)};
            const result = await bidsCollections.deleteOne(query);
            console.log(result)
            res.send(result)
        })



        await client.db("admin").command({ping:1});
            console.log("Pinged your deployment. You successfully connected to MongoDB!");
    }
    finally{

    }

}
run().catch(console.dir)

app.listen(port, ()=> {
    console.log(`listening the port in from ${port}`)
})

// client.connect()
// .then(() =>{
//     app.listen(port, ()=> {
//     console.log(`listening the port in connencted ${port}`)
// })
// })
// .catch(console.dir)