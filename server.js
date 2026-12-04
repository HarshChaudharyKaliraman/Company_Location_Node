//This application redirects to index1.html
//On clicking on the submit button, the data is sent through the POST request
//The data through POST request is received through the request object and is saved to the database
//There is also a middleware that handles the error in the page
//The user can also login by providing the email and the password in the login page.
//If the data entered is correct, it displays a message, "You are an authentic user." Otherwise, it displays a message, "You are not an authorised user."

const express = require('express');
const app = express();
const port = 3000;
const path = require('path');
const fs = require('fs');
const session = require("express-session");
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, "views"));
app.use(
  session({
    secret: "your-secret-key",
    resave: false,
    saveUninitialized: false,
  })
);


var MongoClient = require('mongodb').MongoClient;
//var url = "mongodb://localhost:27017/";
var url = "mongodb+srv://harshjaa892:speeddemonking@cluster0.2qjiqt3.mongodb.net/"

const bodyParser = require('body-parser');
let bookingAvailable = true;
app.use(express.urlencoded({ extended: false }));

MongoClient.connect(url)
  .then((db) => {
    dbo = db.db("companyLocation");
  })
  .catch((err) => {
    console.log('Failed...', err)
  })


app.use(express.static('public'));


app.get('/', function (req, res) {
  res.sendFile(path.join(__dirname, "public", "index1.html"));
})

app.post('/register', async function (req, res) {
  var myobj;
  // Prepare output in JSON format
  myobj = {
    first_name: req.body.first_name,
    last_name: req.body.last_name,
    username: req.body.username,
    password: req.body.pwd,
    booked: false,
  }
  dbo.collection("customers").createIndex({ username: 1 }, { unique: true });
  dbo.collection("customers").insertOne(myobj)
    .then((resolve) => {
      //console.log("1 document inserted");
      //res.write("Welcome "+ myobj.first_name + " " + myobj.last_name);
      //res.write("<br>You have successfully registered");
      //res.end();
      req.session.fname = myobj.first_name;
      req.session.username = myobj.username;
      res.redirect("/success");
    })//end then
    .catch((err) => {
      console.log(err);
    }) //end catch
})//End register



app.post('/login', function (req, res) {
  //res.setHeader('Content-Type', 'text/html');
  //res.write("<link rel=stylesheet type=text/css href=mystyle.css>");
  var q = { username: req.body.username, password: req.body.pwd };
  dbo.collection("customers").find(q).toArray()
    .then((resolve) => {
      if (resolve.length == 0) {
        //res.write("You are not an authorised user<br>")
        res.redirect("errorpage.html");
      }
      else {
        //res.write("You are an authentic user<br>");
        req.session.fname = resolve[0].first_name;
        req.session.username = resolve[0].username;
        res.redirect("/success");
      }
      res.end();
    })
    .catch((err) => { console.log(err); });
})


app.get('/success', async function (req, res) {
  if (req.session.fname) {
    let computer = null;
    const fname = req.session.fname;
    const username = req.session.username;
    var q = { username: username };
    const userdata = await dbo.collection("customers").find(q).toArray();
    if (userdata[0].booked == true) {
      const userbooking = await dbo.collection("bookings").find(q).toArray();
      location = userbooking[0].location;
    }
    else {
      location = null;
    }
    const data = {
      message: fname,
      booked: userdata[0].booked,
      location: location,
      bstatus: bookingAvailable,
    };
    bookingAvailable = true;
    res.render('success', { data });
  }
  else {
    res.redirect("errorpage.html");
  }
});


app.post("/bookSlot", async (req, res) => {
  const myslot = {
    username: req.session.username,
    location: req.body.location,
  };
  const q = {
    location: req.body.location,
  };
  const vacancies = {
    Mumbai: 5,
    Kolkata: 4,
    Gurgaon: 4,
    Bangalore: 2
  }
  const bookingStatus = await dbo.collection("bookings").find(q).toArray();
  const city = req.body.location;
  //console.log(bookingStatus.length);
  if (bookingStatus.length < vacancies[city]) {
    dbo.collection("bookings").insertOne(myslot)
      .then((resolve) => {
        dbo.collection("customers").updateOne(
          { username: req.session.username },    // Filter criteria
          { $set: { booked: true } }       // Update operation
        )
          .then((resolve) => {
            //res.send("Your slot is booked successfully");
            res.redirect("/success");
          })
      })//end then
      .catch((err) => {
        console.log(err);
      }) //end catch
  }//end If
  else {
    bookingAvailable = false;
    res.redirect("/success");
  }
});


app.get("/logout", (req, res) => {
  // Destroy the session and redirect to the login page
  req.session.destroy(() => {
    res.redirect("/login.html");
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack); // Log the error stack trace
  res.status(500).send(err.message); // Send a 500 error response
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});