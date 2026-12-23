import HomeClient from '../components/HomeClient';
import { CityLinks } from '../components/CityLinks';
import { getAllCitySlugs } from '../lib/db';

export default function Home() {
  return <HomeClient cityLinks={<CityLinks cities={getAllCitySlugs()} />} />;
}
