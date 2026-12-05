"use client";

import { useState } from "react";
import { useArtworkAnalysis } from "./fidget/artwork-analysis";
import { UvStudio } from "./fidget/uv-studio";

export function KeychainMaker() {
  const [artwork,setArtwork]=useState({image:null as string|null,name:"",strip:false});
  const analysis=useArtworkAnalysis(artwork.image,artwork.name,artwork.strip);
  return <UvStudio category="KEYCHAIN_UV" artwork={artwork} setArtwork={setArtwork} analysis={analysis}/>;
}
