import { PlantSimulator } from '@/components/plant-simulator';

export default function Home() {
  return (
    <div className="relative w-full h-screen overflow-hidden bg-background">
      <PlantSimulator />
    </div>
  );
}
