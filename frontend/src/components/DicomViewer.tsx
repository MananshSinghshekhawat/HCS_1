import React, { useEffect, useRef, useState } from 'react';
// @ts-ignore
import * as cornerstone from 'cornerstone-core';
// @ts-ignore
import dicomParser from 'dicom-parser';
// @ts-ignore
import * as cornerstoneWADOImageLoader from 'cornerstone-wado-image-loader';

// Initialize cornerstone integrations
cornerstoneWADOImageLoader.external.cornerstone = cornerstone;
cornerstoneWADOImageLoader.external.dicomParser = dicomParser;

// Fallback configuration for Vite without Web Workers to avoid deployment headaches for a 'Lite' viewer
// For full production, web workers should be fully configured in Vite public dir.
cornerstoneWADOImageLoader.configure({
    beforeSend: function(_xhr: any) {
        // Add custom headers here if needed
    }
});

interface DicomViewerProps {
  url: string;
}

const DicomViewer: React.FC<DicomViewerProps> = ({ url }) => {
  const viewerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!viewerRef.current) return;

    // Enable the DOM Element for use with Cornerstone
    try {
      cornerstone.enable(viewerRef.current);
    } catch(e) {}

    const loadDicom = async () => {
      try {
        setLoading(true);
        setError(null);
        // Prefix with wadouri: for the absolute backend path
        const imageId = `wadouri:http://localhost:5000${url}`;
        
        const image = await cornerstone.loadAndCacheImage(imageId);
        
        if (viewerRef.current) {
           cornerstone.displayImage(viewerRef.current, image);
        }
      } catch (err: any) {
        console.error('Failed to load DICOM:', err);
        setError('Failed to load DICOM scan. File parsing error or unsupported transfer syntax.');
      } finally {
        setLoading(false);
      }
    };

    loadDicom();

    return () => {
      if (viewerRef.current) {
        cornerstone.disable(viewerRef.current);
      }
    };
  }, [url]);

  return (
    <div className="relative w-full h-48 bg-black rounded overflow-hidden shadow-inner flex items-center justify-center">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center text-white/70 z-10 bg-black/50">
          Loading Scan...
        </div>
      )}
      
      {error ? (
        <div className="absolute inset-0 flex items-center justify-center text-red-500 text-xs font-semibold p-4 text-center z-10 bg-black/80">
          {error}
        </div>
      ) : (
        <div 
           ref={viewerRef} 
           className="w-full h-full"
           onContextMenu={(e) => e.preventDefault()}
        />
      )}
      <div className="absolute bottom-2 right-2 text-white/50 text-[10px] font-mono pointer-events-none z-20">
        DICOM Viewer
      </div>
    </div>
  );
};

export default DicomViewer;
