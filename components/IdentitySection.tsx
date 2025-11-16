
import React from 'react';

const IdentitySection: React.FC = () => {
  return (
    <div className="animate-fade-in flex flex-col items-center justify-center h-full">
        <div className="w-full max-w-2xl text-center mb-10">
            <h2 className="text-3xl font-bold text-white mb-4">Your Sovereign OoduaID</h2>
            <p className="text-slate-400">
                Claim your verifiable, decentralized identity. OoduaID is your passport to the OoduaVerse, fostering genuine community, collaboration, and governance within a secure, ethical framework.
            </p>
        </div>

        <div className="w-full max-w-lg perspective-1000">
            <div className="relative w-full h-64 transition-transform duration-500 transform-style-preserve-3d hover:rotate-y-3">
                <div className="absolute w-full h-full bg-slate-900/50 backdrop-blur-md rounded-2xl shadow-2xl shadow-yellow-500/10 border border-slate-700 p-6 flex flex-col justify-between"
                    style={{
                        backgroundImage: `
                            radial-gradient(circle at top left, rgba(250, 204, 21, 0.1), transparent 40%),
                            radial-gradient(circle at bottom right, rgba(234, 179, 8, 0.1), transparent 40%)
                        `
                    }}
                >
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-xs text-yellow-400 uppercase tracking-widest">OoduaID</p>
                            <h3 className="text-2xl font-bold text-white">Adéolá Akínwándé</h3>
                        </div>
                        <p className="font-display text-2xl text-yellow-400/80">O.V.</p>
                    </div>

                    <div className="text-left">
                        <p className="text-sm text-slate-400">ID Number</p>
                        <p className="font-mono text-lg text-slate-200 tracking-widest">0x1A...8F3B</p>
                    </div>
                </div>
            </div>
        </div>
        
        <div className="mt-10 text-center">
            <button className="bg-yellow-400 text-slate-950 font-bold py-3 px-8 rounded-lg hover:bg-yellow-300 transition-colors shadow-lg shadow-yellow-500/20">
                Verify Identity on DeltaOS Ledger
            </button>
        </div>
    </div>
  );
};

export default IdentitySection;
