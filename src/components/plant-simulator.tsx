"use client";

import React, { useState, useEffect, useRef, useCallback, type FC } from 'react';
import * as THREE from 'three';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Progress } from "@/components/ui/progress";
import { Sun, Droplets, Wind, HeartPulse, Sprout, Play, Pause, FastForward } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";


type GrowthStage = 'Seed' | 'Sprout' | 'Small Plant' | 'Mature Plant' | 'Dead';
const GROWTH_STAGES: GrowthStage[] = ['Seed', 'Sprout', 'Small Plant', 'Mature Plant'];

type StatDisplayProps = {
  icon: React.ElementType;
  label: string;
  value: number;
  unit: string;
  progress: number;
  colorClass: string;
};

const StatDisplay: FC<StatDisplayProps> = ({ icon: Icon, label, value, unit, progress, colorClass }) => (
  <div className="space-y-1">
    <div className="flex justify-between items-center text-sm">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-muted-foreground" />
        <span className="font-medium">{label}</span>
      </div>
      <span className="text-muted-foreground">{value.toFixed(1)} {unit}</span>
    </div>
    <Progress value={progress} className={cn("h-2", colorClass)} />
  </div>
);


export function PlantSimulator() {
  const mountRef = useRef<HTMLDivElement>(null);
  
  const [growthStage, setGrowthStage] = useState<GrowthStage>('Seed');
  const [waterLevel, setWaterLevel] = useState(5.0);
  const [health, setHealth] = useState(80);
  const [growthProgress, setGrowthProgress] = useState(0);
  const [isDead, setIsDead] = useState(false);
  const [lightIntensity, setLightIntensity] = useState(0.7);
  const [airQuality, setAirQuality] = useState(0.8);
  const [isRunning, setIsRunning] = useState(true);
  const [timeSpeed, setTimeSpeed] = useState('1'); // hours per second
  
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const masterGroupRef = useRef<THREE.Group | null>(null);
  const stemRef = useRef<THREE.Mesh | null>(null);
  const leavesRef = useRef<THREE.Group | null>(null);
  const directionalLightRef = useRef<THREE.DirectionalLight | null>(null);

  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });

  const advanceTime = useCallback((hours: number) => {
    if (isDead) return;

    let newWaterLevel = waterLevel - (0.1 * hours);
    newWaterLevel = Math.max(0, newWaterLevel);
    
    let healthChange = 0;
    if (newWaterLevel < 2.0) healthChange -= (15 / 24) * hours;
    else if (newWaterLevel > 8.0) healthChange -= (5 / 24) * hours;
    else healthChange += (2 / 24) * hours;

    if (lightIntensity < 0.3 || lightIntensity > 0.95) healthChange -= (10 / 24) * hours;
    else if (lightIntensity >= 0.4 && lightIntensity <= 0.9) healthChange += (1 / 24) * hours;

    if (airQuality < 0.5) healthChange -= (12 / 24) * hours;

    const newHealth = Math.max(0, Math.min(100, health + healthChange));

    let growthAmount = 0;
    if (newHealth > 20 && growthStage !== 'Mature Plant') {
      let growthFactor = (newHealth / 100) * (lightIntensity) * (airQuality);
      if (newWaterLevel < 2.0 || newWaterLevel > 8.0) growthFactor *= 0.5;
      growthAmount = growthFactor * hours * 1.5;
    }
    
    const newGrowthProgress = Math.min(100, growthProgress + growthAmount);

    setWaterLevel(newWaterLevel);
    setHealth(newHealth);
    setGrowthProgress(newGrowthProgress);

    if (newGrowthProgress >= 100) {
      const currentStageIndex = GROWTH_STAGES.indexOf(growthStage);
      if (currentStageIndex < GROWTH_STAGES.length - 1) {
        setGrowthStage(GROWTH_STAGES[currentStageIndex + 1]);
        setGrowthProgress(0);
      }
    }
    
    if (newHealth <= 0 && !isDead) {
      setIsDead(true);
      setGrowthStage('Dead');
    }

  }, [isDead, waterLevel, health, growthProgress, lightIntensity, airQuality, growthStage]);

  const addWater = () => {
    if (isDead) return;
    setWaterLevel(prev => Math.min(10.0, prev + 2.5));
  };
  
  useEffect(() => {
    if (!isRunning || isDead) return;

    const interval = setInterval(() => {
        advanceTime(parseFloat(timeSpeed));
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, isDead, timeSpeed, advanceTime]);

  useEffect(() => {
    if (!mountRef.current) return;
    
    const scene = new THREE.Scene();
    
    const camera = new THREE.PerspectiveCamera(75, mountRef.current.clientWidth / mountRef.current.clientHeight, 0.1, 1000);
    camera.position.set(0, 3, 5);
    cameraRef.current = camera;
    
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, lightIntensity);
    directionalLight.position.set(5, 10, 7.5);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    scene.add(directionalLight);
    directionalLightRef.current = directionalLight;

    const masterGroup = new THREE.Group();
    scene.add(masterGroup);
    masterGroupRef.current = masterGroup;

    const soilGeometry = new THREE.CylinderGeometry(1.15, 1.15, 0.2, 32);
    const soilMaterial = new THREE.MeshStandardMaterial({ color: 0x4a2e2a, roughness: 0.8, metalness: 0.1 });
    const soil = new THREE.Mesh(soilGeometry, soilMaterial);
    soil.position.y = 0.9;
    soil.receiveShadow = true;

    const potGeometry = new THREE.CylinderGeometry(1.2, 1, 2, 32);
    const potMaterial = new THREE.MeshStandardMaterial({ color: "#c2a284", roughness: 0.6, metalness: 0.2 });
    const pot = new THREE.Mesh(potGeometry, potMaterial);
    pot.receiveShadow = true;
    pot.castShadow = true;
    pot.add(soil);
    masterGroup.add(pot);

    const plantGroup = new THREE.Group();
    plantGroup.position.y = 1.0;
    masterGroup.add(plantGroup);
    
    const stemGeometry = new THREE.CylinderGeometry(0.05, 0.1, 1, 8);
    const stemMaterial = new THREE.MeshStandardMaterial({ color: "#386641", roughness: 0.7 });
    const stem = new THREE.Mesh(stemGeometry, stemMaterial);
    stem.castShadow = true;
    stemRef.current = stem;
    plantGroup.add(stem);
    
    const leavesGroup = new THREE.Group();
    const leafGeometry = new THREE.BoxGeometry(0.6, 0.02, 0.4);
    const leafMaterial = new THREE.MeshStandardMaterial({ color: "#386641", side: THREE.DoubleSide, roughness: 0.6, metalness: 0.05 });
    
    for (let i = 0; i < 10; i++) {
      const leaf = new THREE.Mesh(leafGeometry, leafMaterial);
      leaf.position.y = 0.2 + i * 0.3;
      leaf.position.x = (i % 2 === 0 ? 1 : -1) * 0.25;
      leaf.rotation.y = Math.random() * Math.PI;
      leaf.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.3;
      leaf.castShadow = true;
      leaf.visible = false;
      leavesGroup.add(leaf);
    }
    leavesRef.current = leavesGroup;
    plantGroup.add(leavesGroup);
    
    const onMouseDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
    };
    const onMouseMove = (e: MouseEvent) => {
      if (isDraggingRef.current && masterGroupRef.current) {
        const deltaMove = { 
            x: e.clientX - previousMousePositionRef.current.x,
            y: e.clientY - previousMousePositionRef.current.y
        };
        masterGroupRef.current.rotation.y += deltaMove.x * 0.005;
        masterGroupRef.current.rotation.x += deltaMove.y * 0.005;
        // Clamp vertical rotation
        masterGroupRef.current.rotation.x = Math.max(-Math.PI / 4, Math.min(Math.PI / 4, masterGroupRef.current.rotation.x));
        previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
      }
    };
    const onMouseUp = () => { isDraggingRef.current = false; };
    
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    const handleResize = () => {
        if(mountRef.current && rendererRef.current && cameraRef.current) {
            cameraRef.current.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
            cameraRef.current.updateProjectionMatrix();
            rendererRef.current.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
        }
    };
    window.addEventListener('resize', handleResize);
    
    const animate = () => {
      requestAnimationFrame(animate);
      if(rendererRef.current && cameraRef.current) {
        rendererRef.current.render(scene, cameraRef.current);
      }
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mouseup', onMouseUp);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('mousemove', onMouseMove);
      mountRef.current?.removeChild(renderer.domElement);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (directionalLightRef.current) directionalLightRef.current.intensity = lightIntensity;
    if (!stemRef.current || !leavesRef.current) return;
    
    const dead = isDead || growthStage === 'Dead';
    const deadMaterial = new THREE.MeshStandardMaterial({ color: "#8B4513", roughness: 0.9, metalness: 0 });
    const aliveMaterial = new THREE.MeshStandardMaterial({ color: "#386641", roughness: 0.7 });

    (stemRef.current.material as THREE.MeshStandardMaterial) = dead ? deadMaterial : aliveMaterial;
    leavesRef.current.children.forEach(leaf => {
        (leaf as THREE.Mesh).material = dead ? deadMaterial : aliveMaterial;
    });
    
    if(dead) {
      if (stemRef.current.scale.y > 0.1) stemRef.current.scale.y *= 0.99;
      return;
    };
    
    let stemScaleY = 0.01;
    let visibleLeaves = 0;
    
    switch(growthStage) {
      case 'Seed': break;
      case 'Sprout':
        stemScaleY = 0.2 + (growthProgress / 100) * 0.3;
        visibleLeaves = 2;
        break;
      case 'Small Plant':
        stemScaleY = 0.5 + (growthProgress / 100) * 0.8;
        visibleLeaves = 5;
        break;
      case 'Mature Plant':
        stemScaleY = 1.3 + (growthProgress / 100) * 1.2;
        visibleLeaves = 10;
        break;
    }

    stemRef.current.scale.y = stemScaleY;
    stemRef.current.position.y = stemScaleY / 2;
    
    leavesRef.current.children.forEach((leaf, i) => { leaf.visible = i < visibleLeaves; });

  }, [growthStage, growthProgress, lightIntensity, isDead]);


  return (
    <>
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <Card className="absolute top-4 right-4 w-96 max-w-[calc(100%-2rem)] max-h-[calc(100%-2rem)] overflow-y-auto shadow-2xl bg-card/80 backdrop-blur-sm md:top-4 md:right-4 bottom-4 left-4 md:left-auto md:w-96">
        <CardHeader>
          <CardTitle className="font-headline text-2xl text-primary">Verdant Virtuals</CardTitle>
          <CardDescription>An elegant simulation of botanical life.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center font-bold text-lg text-primary/80">{isDead ? "The plant has withered" : `Stage: ${growthStage}`}</div>
          
          <StatDisplay icon={HeartPulse} label="Health" value={health} unit="" progress={health} colorClass="[&>div]:bg-red-500" />
          <StatDisplay icon={Sprout} label="Growth Progress" value={growthProgress} unit="%" progress={growthProgress} colorClass="[&>div]:bg-primary" />
          <StatDisplay icon={Droplets} label="Water Level" value={waterLevel} unit="/ 10" progress={waterLevel * 10} colorClass="[&>div]:bg-blue-500" />

          <div className="space-y-1 pt-2">
            <div className="flex justify-between items-center text-sm">
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-muted-foreground" />
                <span className="font-medium">Light Intensity</span>
              </div>
              <span className="text-muted-foreground">{(lightIntensity * 100).toFixed(0)}%</span>
            </div>
            <Slider value={[lightIntensity * 100]} onValueChange={([val]) => setLightIntensity(val / 100)} max={100} step={1} disabled={isDead} />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center text-sm">
              <div className="flex items-center gap-2">
                <Wind className="w-4 h-4 text-muted-foreground" />
                <span className="font-medium">Air Quality</span>
              </div>
              <span className="text-muted-foreground">{(airQuality * 100).toFixed(0)}%</span>
            </div>
            <Slider value={[airQuality * 100]} onValueChange={([val]) => setAirQuality(val / 100)} max={100} step={1} disabled={isDead} />
          </div>

        </CardContent>
        <CardFooter className="flex-col space-y-2">
            <Button onClick={addWater} disabled={isDead} className="w-full">
              <Droplets className="mr-2 h-4 w-4" /> Add Water
            </Button>
            <div className="grid grid-cols-2 gap-2 w-full">
               <Button variant="outline" onClick={() => setIsRunning(!isRunning)} disabled={isDead}>
                {isRunning ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
                {isRunning ? 'Pause' : 'Play'}
              </Button>
              <Select value={timeSpeed} onValueChange={setTimeSpeed} disabled={isDead}>
                <SelectTrigger className="w-full">
                  <FastForward className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Speed" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 hr/sec</SelectItem>
                  <SelectItem value="6">6 hr/sec</SelectItem>
                  <SelectItem value="24">1 day/sec</SelectItem>
                </SelectContent>
              </Select>
            </div>
        </CardFooter>
      </Card>
    </>
  );
}
