require('dotenv').config();
const mongoose = require('mongoose'); const { Place } = require('./models');
const data = [
['Lalbagh Botanical Garden','Basavanagudi','A 240-acre garden with a glass house modelled on London’s Crystal Palace and a famous flower show every Republic Day.','Visit before 9 AM to beat the crowds.'],
['Cubbon Park','Central Bengaluru','A 300-acre green lung in the city centre, with bamboo groves and a red-brick State Central Library.','Closed to vehicles on weekends.'],
['Bangalore Palace','Vasanth Nagar','A Tudor-style palace with turrets and fortified walls, inspired by Windsor Castle.','Often hosts concerts on its lawns.'],
['Vidhana Soudha','Ambedkar Veedhi','The granite seat of the Karnataka legislature, built in Neo-Dravidian style.','Lit up in the evening on Sundays.'],
['Tipu Sultan’s Summer Palace','Chamarajpet','A two-storey wooden palace with ornate pillars and arches, once a retreat of Mysore’s ruler.','Right next to the Venkataramana Temple.'],
['Bull Temple','Basavanagudi','A temple with a monolithic Nandi bull, one of the largest in India, carved from a single granite rock.','Peanut fair held here every November.'],
['Nandi Hills','Chikkaballapur','A hill fortress famed for sunrise views above the clouds, about 60 km from the city.','Reach by 5:30 AM for the sunrise.'],
['Bannerghatta National Park','Bannerghatta','Home to a zoo, a butterfly park and jungle safaris on the city’s southern edge.','Book safari slots in advance.'],
['Commercial Street','Shivajinagar','A busy shopping street known for textiles, jewellery and street food.','Bargain – prices are often negotiable.'],
['ISKCON Temple','Rajajinagar','A modern temple complex on a hillock with a golden flagstaff and huge prasadam kitchens.','Dress modestly; phones must be stored.'],
['Visvesvaraya Museum','Kasturba Road','An industrial and technological museum with a giant dinosaur at its entrance.','Great for kids and curious adults.'],
['Ulsoor Lake','Halasuru','A historic lake with boating and a small island, close to MG Road.','Boats run from morning till evening.']];
(async () => { await mongoose.connect(process.env.MONGO_URI); await Place.deleteMany({});
  await Place.insertMany(data.map(([name, area, clue, tip]) => ({ name, area, clue, tip })));
  console.log('Seeded', data.length); process.exit(0); })();
