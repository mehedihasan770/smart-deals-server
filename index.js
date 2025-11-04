const express = require('express');
const cors = require('cors');
const admin = require("firebase-admin");
const jwt = require('jsonwebtoken');
require('dotenv').config()
const app = express();
const port = process.env.PORT || 3000;

const serviceAccount = require('./my-react-projact-firebase-adminsdk-fbsvc-ce9b25db54.json')

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


app.use(cors());
app.use(express.json())

const verifyFBToken1 = async (req, res, next) => {
    const authorization = req.headers.authorization;
    if(!authorization){
        return res.status(401).send({message: 'unauthorized access'})
    }
    const token = authorization.split(' ')[1];
    try{
        const decoded = await admin.auth().verifyIdToken(token);
        console.log('inside the token', decoded)
        req.token_email = decoded.email
        next()
    }
    catch(error){
        return res.status(401).send({message: 'unauthorized access'})
    }
}

// const logger = (req, res, next) => {
//     // console.log('log info')
//     next()
// }

// const verifyFBToken = async (req, res, next) => {
//     // console.log('in the verify now', req.headers.authorization)
    
//     if(!req.headers.authorization){
//         return res.status(401).send({message: 'unauthorized access'})
//     }
//     const token = req.headers.authorization.split(' ')[1];
//     if(!token){
//         return res.status(401).send({message: 'unauthorized access'})
//     }
//     try{
//         const userInfo = await admin.auth().verifyIdToken(token)
//         req.token_email = userInfo.email;
//         console.log("after email", userInfo);
//         next();
//     }
//     catch{
//         return res.status(401).send({message: 'unauthorized access'})
//     }
// }

// const verifyLocalToken = async (req, res, next) => {
//     // console.log('in the verify now', req.headers.authorization)
//     const authorization = req.headers.authorization;
//     if(!authorization){
//         return res.status(401).send({message: '1 unauthorized access'})
//     }
//     const token = authorization.split(' ')[1];
//     if(!token){
//         return res.status(401).send({message: '2 unauthorized access'})
//     }

//     jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
//         if(err){
//             return res.status(401).send({message: '3 unauthorized access'})
//         }
//         req.token_email = decoded.email;
//         next()
//     })
// }


const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.k3g2gk9.mongodb.net/?appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    await client.connect();


    const productsDB = client.db('productsDB')
    const productsCollection = productsDB.collection('products')
    const bidsCollection = productsDB.collection('bids')
    const usersCollection = productsDB.collection('users')

    app.post('/getToken', (req, res) => {
        const loggedUser = req.body
        const token = jwt.sign(loggedUser, process.env.JWT_SECRET, {expiresIn: '1h'})
        res.send({token: token});
    })

    app.post('/users',async (req, res) => {
        const newUser = req.body;

        const email = req.body.email;
        const query = {email: email}
        const existUser = await usersCollection.findOne(query)
        if(existUser){
            res.send({error: 'user already exits'})
        }
        else{
            const result = await usersCollection.insertOne(newUser)
            res.send(result)  
        }
        
    })

    app.get('/products',async (req, res) => {
        // const projectFields = {title: 1, price_min: 1, price_max: 1, image: 1,}
        // const cursor = productsCollection.find().sort({price_min: -1}).skip(2).limit(2).project(projectFields)
        console.log(req.query)
        const email = req.query.email;
        const query = {}
        if(email){
            query.email = email;
        }
        const cursor = productsCollection.find(query)
        const result = await cursor.toArray()
        res.send(result)
    })

    app.get('/products/:id',async (req, res) => {
        const id = req.params.id;
        console.log(id)
        const query = {_id: new ObjectId(id)};
        const result = await productsCollection.findOne(query)
        res.send(result)
    })

    app.post('/products', verifyFBToken1, async (req, res) => {
        // console.log('headers in the pst', req.headers)
        const newProducts = req.body;
        const result = await productsCollection.insertOne(newProducts)
        res.send(result)
    })

    app.patch('/products/:id',async (req, res) => {
        const id = req.params.id;
        const updatedProducts = req.body;
        const query = {_id: new ObjectId(id)};
        const update = {
            $set: {
                name: updatedProducts.name,
                price: updatedProducts.price
            }
        }
        const result = await productsCollection.updateOne(query, update);
        res.send(result)
    })

    app.get('/latest-products',async (req, res ) => {
        const cursor = productsCollection.find().sort({created_at: -1})
        const result = await cursor.toArray()
        res.send(result)
    })

    app.delete('/products/:id',async (req, res) => {
        const id = req.params.id;
        const query = {_id: new ObjectId(id)}
        const result = await productsCollection.deleteOne(query)
        res.send(result)
    })

    // 
    app.get('/bids',verifyFBToken1, async (req, res) => {
        // console.log('headers', req.headers)
        const email = req.query.email;
        const query = {}
        if(email){
            query.buyer_email = email;
            if(email !== req.token_email){
                return res.status(403).send({message: 'forbids access'})
            }
        }
        // if(email !== req.token_email){
        //     return res.status(403).send({message: 'forbidden access'})
        // }
        const cursor = bidsCollection.find(query)
        const result = await cursor.toArray()
        res.send(result)
    })


    // firebase
    // app.get('/bids', logger, verifyFBToken, async (req, res) => {
    //     // console.log('headers', req)
    //     const email = req.query.email;
    //     const query = {}
    //     if(email){
    //         if(email !== req.token_email){
    //             return res.status(403).send({message: 'forbids access'})
    //         }
    //         query.buyer_email = email;
    //     }
    //     const cursor = bidsCollection.find(query)
    //     const result = await cursor.toArray()
    //     res.send(result)
    // })

    app.get('/bids/byProduct/:productId', async (req, res) => {
        const productId = req.params.productId;
        const query = {product: productId}
        const cursor = bidsCollection.find(query).sort({bid_price: -1})
        const result = await cursor.toArray()
        res.send(result)
    })

    // app.get('/bids', async (req, res) => {
    //     const query = {}
    //     if(query.email){
    //         query.buyer_email = email
    //     }

    //     const cursor = bidsCollection.find(query)
    //     const result = await cursor.toArray()
    //     res.send(result)
    // })

    app.post('/bids',async (req, res) => {
        const newBids = req.body;
        const result = await bidsCollection.insertOne(newBids)
        res.send(result)
    })

    app.delete('/bids/:id',async (req, res) => {
        const id = req.params.id;
        const query = {_id: new ObjectId(id)}
        const result = await bidsCollection.deleteOne(query)
        res.send(result)
    })


    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {}
}
run().catch(console.dir);


app.get('/', (req, res) => {
    res.send('Smart server is running')
})

app.listen(port, () => {
    console.log(`Smart server is running on port ${port}`)
})