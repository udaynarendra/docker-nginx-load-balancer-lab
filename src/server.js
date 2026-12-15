import express from 'express';
import os, { hostname } from 'node:os';

const app=express();

const PORT = process.env.PORT || 5000;
const SERVER_ID=process.env.SERVER_ID || os.hostname();

app.get('/',(req,res)=>{
    res.json({
        message:'Request successfully processed',
        server:SERVER_ID,
        hostname:os.hostname()
    })
})


app.get('/health',(req,res)=>{
    res.status(200).json({
        status:"healthy",
        server:SERVER_ID
    })
})


app.listen(PORT,"0.0.0.0",()=>{
    console.log(`server ${SERVER_ID} running on port ${PORT}`);
})