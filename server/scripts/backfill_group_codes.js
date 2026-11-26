import mongoose from 'mongoose';
import dotenv from 'dotenv';
import dns from 'dns';
import { StudyGroup, generateGroupCode } from '../models/StudyGroup.js';

dotenv.config();
dns.setServers(['8.8.8.8', '1.1.1.1']);

async function backfill() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to DB');

  const groups = await StudyGroup.find({});
  console.log(`Found ${groups.length} study groups.`);

  for (const g of groups) {
    if (!g.groupCode) {
      g.groupCode = generateGroupCode(g.department, g.semester, g.section);
      await g.save();
      console.log(`Assigned code ${g.groupCode} to group "${g.groupName}"`);
    } else {
      console.log(`Group "${g.groupName}" already has code: ${g.groupCode}`);
    }
  }

  await mongoose.disconnect();
  console.log('Backfill finished.');
}

backfill().catch(console.error);

