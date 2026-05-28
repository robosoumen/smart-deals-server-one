const express = require('express');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const cors = require('cors');
const app = express();
const port = process.env.PORT || 3000

// middleware
app.use(cors());
app.use(express.json());

// jTWEGt5ZwNDmryQY   simple-smart-deals

const uri = "mongodb+srv://simple-smart-deals:jTWEGt5ZwNDmryQY@cluster0.kbxs8tk.mongodb.net/?appName=Cluster0";

app.get('/', (req, res) => {
    console.log('my first node server hello soumen')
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
        const productCollections = myDB.collection('products')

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

        app.get('/product', async(req, res) => {
            const cursor = productCollections.find();
            const result = await cursor.toArray();
            res.send(result)
        })

        app.get('/product/:id', async(req, res) => {
            const id = req.params.id;
            const query = { _id : new ObjectId(id)};
            const result = await productCollections.findOne(query);
            res.send(result);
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