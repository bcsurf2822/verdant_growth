"use client";

import React, { useState, useEffect, useRef, useCallback, type FC } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Sun, Droplets, Wind, HeartPulse, Sprout, Play, Pause, FastForward } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";


type GrowthStage = 'Seed' | 'Sprout' | 'Small Plant' | 'Mature Plant';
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
  const [health, setHealth] = useState(100);
  const [growthProgress, setGrowthProgress] = useState(0);
  const [isRunning, setIsRunning] = useState(true);
  const [timeSpeed, setTimeSpeed] = useState('1'); // hours per second
  
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const stemRef = useRef<THREE.Mesh | null>(null);
  const leavesRef = useRef<THREE.Group | null>(null);
  const directionalLightRef = useRef<THREE.DirectionalLight | null>(null);

  const advanceTime = useCallback((hours: number) => {
    // Keep plant healthy for continuous growth
    setHealth(100);
    setWaterLevel(5.0);
    
    let growthAmount = 0;
    if (growthStage !== 'Mature Plant') {
      const lightIntensity = directionalLightRef.current?.intensity || 0.7;
      let growthFactor = (100 / 100) * lightIntensity * 0.9; // Optimal health and air
      growthAmount = growthFactor * hours * 1.5;
    }
    
    const newGrowthProgress = Math.min(100, growthProgress + growthAmount);

    setGrowthProgress(newGrowthProgress);

    if (newGrowthProgress >= 100) {
      const currentStageIndex = GROWTH_STAGES.indexOf(growthStage);
      if (currentStageIndex < GROWTH_STAGES.length - 1) {
        setGrowthStage(GROWTH_STAGES[currentStageIndex + 1]);
        setGrowthProgress(0);
      }
    }

  }, [growthProgress, growthStage]);
  
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
        advanceTime(parseFloat(timeSpeed));
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, timeSpeed, advanceTime]);

  useEffect(() => {
    if (!mountRef.current) return;
    
    const scene = new THREE.Scene();
    
    const camera = new THREE.PerspectiveCamera(75, mountRef.current.clientWidth / mountRef.current.clientHeight, 0.1, 1000);
    camera.position.set(2, 4, 7);
    cameraRef.current = camera;
    
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.1;
    controls.screenSpacePanning = false;
    controls.minDistance = 2;
    controls.maxDistance = 15;
    controls.maxPolarAngle = Math.PI / 2;

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffeedd, 1.5);
    directionalLight.position.set(5, 10, 7.5);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 50;
    directionalLight.shadow.bias = -0.001;

    scene.add(directionalLight);
    directionalLightRef.current = directionalLight;

    const masterGroup = new THREE.Group();
    scene.add(masterGroup);

    const soilGeometry = new THREE.CylinderGeometry(1.45, 1.45, 0.3, 32);
    const soilMaterial = new THREE.MeshStandardMaterial({ color: 0x5c3c2a, roughness: 0.9, metalness: 0.1 });
    const soil = new THREE.Mesh(soilGeometry, soilMaterial);
    soil.position.y = 0.95;
    soil.receiveShadow = true;

    const potGeometry = new THREE.CylinderGeometry(1.5, 1.2, 2, 32);
    const potMaterial = new THREE.MeshStandardMaterial({ color: "#d2a284", roughness: 0.8, metalness: 0.2 });
    const pot = new THREE.Mesh(potGeometry, potMaterial);
    pot.receiveShadow = true;
    pot.castShadow = true;
    pot.add(soil);
    masterGroup.add(pot);

    const plantGroup = new THREE.Group();
    plantGroup.position.y = 1.1;
    masterGroup.add(plantGroup);
    
    const stemGeometry = new THREE.CylinderGeometry(0.08, 0.15, 1, 8);
    const stemMaterial = new THREE.MeshStandardMaterial({ color: "#4a7c59", roughness: 0.8, metalness: 0.05 });
    const stem = new THREE.Mesh(stemGeometry, stemMaterial);
    stem.castShadow = true;
    stemRef.current = stem;
    plantGroup.add(stem);
    
    const leavesGroup = new THREE.Group();
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.bezierCurveTo(0.1, 0.2, 0.4, 0.8, 0.5, 1.5);
    leafShape.bezierCurveTo(0.4, 0.8, 0.1, 0.2, 0, 0);
    const leafGeometry = new THREE.ShapeGeometry(leafShape);
    leafGeometry.rotateX(Math.PI / 2);
    const leafMaterial = new THREE.MeshStandardMaterial({ color: "#6b9080", side: THREE.DoubleSide, roughness: 0.7, metalness: 0.05 });
    
    for (let i = 0; i < 10; i++) {
      const leaf = new THREE.Mesh(leafGeometry, leafMaterial);
      leaf.position.y = 0.2 + i * 0.3;
      leaf.scale.set(1.2, 1.2, 1.2);
      leaf.position.x = (i % 2 === 0 ? 1 : -1) * 0.1;
      leaf.rotation.y = Math.random() * Math.PI / 4 + (i % 2 === 0 ? -1: 1) * Math.PI/2;
      leaf.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.4 + (Math.random() - 0.5) * 0.2;
      leaf.castShadow = true;
      leaf.visible = false;
      leavesGroup.add(leaf);
    }
    leavesRef.current = leavesGroup;
    plantGroup.add(leavesGroup);
    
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
      controls.update();
      if(rendererRef.current && cameraRef.current) {
        rendererRef.current.render(scene, cameraRef.current);
      }
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      mountRef.current?.removeChild(renderer.domElement);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!stemRef.current || !leavesRef.current) return;
    
    const aliveMaterial = new THREE.MeshStandardMaterial({ color: "#4a7c59", roughness: 0.8, metalness: 0.05 });

    (stemRef.current.material as THREE.MeshStandardMaterial) = aliveMaterial;
    leavesRef.current.children.forEach(leaf => {
        (leaf as THREE.Mesh).material = new THREE.MeshStandardMaterial({ color: "#6b9080", side: THREE.DoubleSide, roughness: 0.7, metalness: 0.05 });
    });
    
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
    
    leavesRef.current.children.forEach((leaf, i) => { 
        leaf.visible = i < visibleLeaves; 
        const leafScale = 0.5 + (i / 10) * 1.5;
        leaf.scale.set(leafScale, leafScale, leafScale);
    });

  }, [growthStage, growthProgress]);


  return (
    <>
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <Card className="absolute top-4 right-4 w-96 max-w-[calc(100%-2rem)] max-h-[calc(100%-2rem)] overflow-y-auto shadow-2xl bg-card/80 backdrop-blur-sm md:top-4 md:right-4 bottom-4 left-4 md:left-auto md:w-96">
        <CardHeader>
          <CardTitle className="font-headline text-2xl text-primary">Verdant Virtuals</CardTitle>
          <CardDescription>An elegant simulation of botanical life.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center font-bold text-lg text-primary/80">{`Stage: ${growthStage}`}</div>
          
          <StatDisplay icon={HeartPulse} label="Health" value={health} unit="" progress={health} colorClass="[&>div]:bg-red-500" />
          <StatDisplay icon={Sprout} label="Growth Progress" value={growthProgress} unit="%" progress={growthProgress} colorClass="[&>div]:bg-primary" />
          <StatDisplay icon={Droplets} label="Water Level" value={waterLevel} unit="/ 10" progress={waterLevel * 10} colorClass="[&>div]:bg-blue-500" />

          <div className="space-y-1 pt-2">
            <div className="flex justify-between items-center text-sm">
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-muted-foreground" />
                <span className="font-medium">Light Intensity</span>
              </div>
              <span className="text-muted-foreground">Optimal</span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center text-sm">
              <div className="flex items-center gap-2">
                <Wind className="w-4 h-4 text-muted-foreground" />
                <span className="font-medium">Air Quality</span>
              </div>
              <span className="text-muted-foreground">Optimal</span>
            </div>
          </div>

        </CardContent>
        <CardFooter className="flex-col space-y-2">
            <div className="grid grid-cols-2 gap-2 w-full">
               <Button variant="outline" onClick={() => setIsRunning(!isRunning)}>
                {isRunning ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
                {isRunning ? 'Pause' : 'Play'}
              </Button>
              <Select value={timeSpeed} onValueChange={setTimeSpeed}>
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
