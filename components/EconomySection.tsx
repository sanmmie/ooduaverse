
import React from 'react';
import { OjaItem } from '../types';
import { WalletIcon } from './icons/Icons';

const ojaItems: OjaItem[] = [
    { id: 1, name: "Bronze Head of an Ooni", artist: "Ife Artistry Guild", price: 150.5, imageUrl: "https://picsum.photos/seed/yoruba-bronze/500/500" },
    { id: 2, name: "Adire Eleko Tapestry", artist: "Abeokuta Weavers", price: 75.2, imageUrl: "https://picsum.photos/seed/yoruba-fabric/500/500" },
    { id: 3, name: "Digital Talking Drum NFT", artist: "Oyo Beats Collective", price: 250.0, imageUrl: "https://picsum.photos/seed/yoruba-drum-nft/500/500" },
    { id: 4, name: "Ifa Divination Oracle (AR)", artist: "Orunmila Innovations", price: 320.8, imageUrl: "https://picsum.photos/seed/yoruba-oracle/500/500" },
];

const OjaItemCard: React.FC<{ item: OjaItem }> = ({ item }) => (
    <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden group transition-transform duration-300 hover:-translate-y-1">
        <img src={item.imageUrl} alt={item.name} className="w-full h-56 object-cover group-hover:opacity-90 transition-opacity" />
        <div className="p-4">
            <h3 className="text-lg font-bold text-white truncate">{item.name}</h3>
            <p className="text-sm text-slate-400 mb-3">by {item.artist}</p>
            <div className="flex justify-between items-center">
                <p className="text-xl font-semibold text-yellow-400">{item.price} <span className="text-sm font-normal text-yellow-500/80">o-coin</span></p>
                <button className="bg-slate-700 text-white px-4 py-2 text-sm rounded-md hover:bg-yellow-400 hover:text-slate-950 font-semibold transition-colors">Acquire</button>
            </div>
        </div>
    </div>
);


const EconomySection: React.FC = () => {
  return (
    <div className="animate-fade-in">
        <div className="flex flex-wrap items-center justify-between gap-6 mb-8">
            <div>
                <h2 className="text-3xl font-bold text-white mb-2">Ojá-Oba Marketplace</h2>
                <p className="text-slate-400 max-w-2xl">
                    A thriving, decentralized marketplace fostering indigenous entrepreneurship and cultural commerce, underpinned by the secure o-coin protocol.
                </p>
            </div>
            <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 flex items-center space-x-4">
                <div className="p-3 bg-yellow-400/10 rounded-full text-yellow-400">
                    <WalletIcon />
                </div>
                <div>
                    <p className="text-sm text-slate-400">DeltaWallet Balance</p>
                    <p className="text-2xl font-bold text-white">4,280.75 <span className="text-base font-normal text-yellow-500/80">o-coin</span></p>
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {ojaItems.map(item => (
                <OjaItemCard key={item.id} item={item} />
            ))}
        </div>
    </div>
  );
};

export default EconomySection;
