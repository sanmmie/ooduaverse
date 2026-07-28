import React, { useState, useEffect, useRef } from 'react';
import { CULTURAL_MOTIFS, getAvatarById } from './avatars';
import { useToast } from './Toast';
import { CameraAvatarModal } from './CameraAvatarModal';
import { saveUserToFirestore } from '../services/firebaseService';
import { generateProfileBanner, generateOriki, generateTextToSpeech, decode, decodeAudioData, generateYorubaAttireStyle } from '../services/geminiService';
import { YorubaOriki, YorubaAttire } from '../types';
import { 
  DbUser, 
  DbWallet, 
  simulateAuthAndRegister, 
  getDbUsers, 
  getDbProviders, 
  getDbWallets, 
  getDbLedger,
  formatLedgerDisplay,
  TransactionStepLog
} from '../services/authMockService';
import { googleSignIn, facebookSignIn, linkedinSignIn, logoutGmail } from '../services/gmailService';
import { downloadSovereignIdentityPDF } from '../services/pdfService';
import { AchievementBadges } from './AchievementBadges';
import { SovereignRank } from './SovereignRank';
import { BiometricVerificationModal } from './BiometricVerificationModal';

interface IdentitySectionProps {
  currentUser: DbUser;
  activeWallet: DbWallet;
  onRefreshSession: () => void;
}

const IdentitySection: React.FC<IdentitySectionProps> = ({ currentUser, activeWallet, onRefreshSession }) => {
  const toast = useToast();
  
  // Local state for editing the active profile
  const [activeTab, setActiveTab] = useState<'passport' | 'edit' | 'culture' | 'register'>('passport');
  const [displayName, setDisplayName] = useState(currentUser.displayName);
  const [bio, setBio] = useState(currentUser.bio);
  const [selectedAvatarId, setSelectedAvatarId] = useState(currentUser.avatarId);
  const [customAvatarUrl, setCustomAvatarUrl] = useState<string | undefined>(currentUser.customAvatarUrl);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // States for Biometric Camera Verification
  const [isBiometricModalOpen, setIsBiometricModalOpen] = useState(false);
  const [isBiometricVerified, setIsBiometricVerified] = useState<boolean>(() => {
    return localStorage.getItem(`ov_biometric_verified_${currentUser.id}`) === 'true';
  });
  const [biometricKey, setBiometricKey] = useState<string | null>(() => {
    return localStorage.getItem(`ov_biometric_key_${currentUser.id}`);
  });

  // States for AI Profile Banner generation
  const [selectedMotifsForBanner, setSelectedMotifsForBanner] = useState<string[]>([currentUser.avatarId]);
  const [bannerPrompt, setBannerPrompt] = useState('');
  const [isGeneratingBanner, setIsGeneratingBanner] = useState(false);
  const [bannerPreviewUrl, setBannerPreviewUrl] = useState<string | undefined>(currentUser.bannerUrl);

  // States for New Registration Flow
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regProvider, setRegProvider] = useState<'google' | 'facebook' | 'linkedin'>('google');
  const [regAvatarId, setRegAvatarId] = useState('olokun');
  const [regBio, setRegBio] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  // States for Transaction Console
  const [consoleLogs, setConsoleLogs] = useState<TransactionStepLog[]>([]);
  const [isConsoleOpen, setIsConsoleOpen] = useState(true);

  // States for Oríki Generator
  const [orikiName, setOrikiName] = useState(currentUser.displayName);
  const [orikiFamilyHistory, setOrikiFamilyHistory] = useState('');
  const [orikiTraits, setOrikiTraits] = useState('');
  const [orikiResult, setOrikiResult] = useState<YorubaOriki | null>(currentUser.oriki || null);
  const [isGeneratingOriki, setIsGeneratingOriki] = useState(false);
  const [isChanting, setIsChanting] = useState(false);
  const [chantError, setChantError] = useState<string | null>(null);

  // States for Virtual Attire
  const [attireCategory, setAttireCategory] = useState<string>('Agbádá');
  const [attireFamilyHistory, setAttireFamilyHistory] = useState('');
  const [attireTraits, setAttireTraits] = useState('');
  const [attireResult, setAttireResult] = useState<YorubaAttire | null>(currentUser.attire || null);
  const [isGeneratingAttire, setIsGeneratingAttire] = useState(false);

  // Refs for Audio playback
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  // Sync state when active user changes
  useEffect(() => {
    setDisplayName(currentUser.displayName);
    setBio(currentUser.bio);
    setSelectedAvatarId(currentUser.avatarId);
    setCustomAvatarUrl(currentUser.customAvatarUrl);
    setBannerPreviewUrl(currentUser.bannerUrl);
    setOrikiName(currentUser.displayName);
    setOrikiResult(currentUser.oriki || null);
    setAttireResult(currentUser.attire || null);
    setIsBiometricVerified(localStorage.getItem(`ov_biometric_verified_${currentUser.id}`) === 'true');
    setBiometricKey(localStorage.getItem(`ov_biometric_key_${currentUser.id}`));
    stopChanting();
  }, [currentUser]);

  const handlePhotoSaved = (photoUrl: string) => {
    setCustomAvatarUrl(photoUrl || undefined);
    const users = getDbUsers();
    const userIdx = users.findIndex(u => u.id === currentUser.id);
    if (userIdx !== -1) {
      const updatedUser = {
        ...users[userIdx],
        customAvatarUrl: photoUrl || undefined,
        updatedAt: new Date().toISOString()
      };
      users[userIdx] = updatedUser;
      localStorage.setItem('ov_users', JSON.stringify(users));
      saveUserToFirestore(updatedUser).catch(e => console.warn('Firestore user save warning:', e));
    }
    onRefreshSession();
  };

  useEffect(() => {
    return () => {
      if (audioSourceRef.current) {
        try {
          audioSourceRef.current.stop();
          audioSourceRef.current.disconnect();
        } catch (e) {}
      }
    };
  }, []);

  const stopChanting = () => {
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
      } catch (e) {}
      audioSourceRef.current = null;
    }
    setIsChanting(false);
  };

  const handleChantOriki = async (textToChant: string) => {
    if (isChanting) {
      stopChanting();
      return;
    }

    setIsChanting(true);
    setChantError(null);
    toast.info("Invoking Gemini voice oracle to chant your personalized praise... Please wait.", "Ancestral Chanting");

    try {
      const audioData = await generateTextToSpeech(textToChant);
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const audioBuffer = await decodeAudioData(
        decode(audioData),
        audioContextRef.current,
        24000,
        1
      );
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      source.start();
      source.onended = () => {
        setIsChanting(false);
        audioSourceRef.current = null;
      };
      audioSourceRef.current = source;
    } catch (err: any) {
      console.error(err);
      setChantError(err.message || "Failed to chant praise poetry.");
      setIsChanting(false);
    }
  };

  const handleGenerateOriki = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orikiName.trim()) {
      toast.error("Please enter a name for the Oríki generation.", "Validation Error");
      return;
    }

    setIsGeneratingOriki(true);
    setChantError(null);
    stopChanting();
    toast.info("Invoking the Royal Bard to craft your personalized praise poetry...", "Weaving Ancestral Praise");

    try {
      const result = await generateOriki(
        orikiName.trim(),
        orikiFamilyHistory.trim(),
        orikiTraits.trim()
      );
      setOrikiResult(result);
      toast.success("Successfully synthesized your personalized Oríki!", "Ancestral Praise Crafted");
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to generate Oríki: " + (err.message || err));
    } finally {
      setIsGeneratingOriki(false);
    }
  };

  const handleSaveOriki = (orikiData: YorubaOriki) => {
    const users = getDbUsers();
    const userIdx = users.findIndex(u => u.id === currentUser.id);
    if (userIdx !== -1) {
      users[userIdx] = {
        ...users[userIdx],
        oriki: orikiData,
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem('ov_users', JSON.stringify(users));
      
      // Log to DeltaOS console
      const logs: TransactionStepLog[] = [
        { timestamp: new Date().toLocaleTimeString(), command: "BEGIN TRANSACTION;", status: "INFO", details: `Binding generated Oríki to Citizen Passport: ${currentUser.displayName}.` },
        { timestamp: new Date().toLocaleTimeString(), command: `UPDATE users SET oriki = json_bind(...) WHERE id='${currentUser.id}';`, status: "SUCCESS", details: `Wrote diacritized Yoruba praise poem securely to local storage database.` },
        { timestamp: new Date().toLocaleTimeString(), command: "COMMIT;", status: "SUCCESS", details: "Praise poetry consolidated on your passport." }
      ];
      setConsoleLogs(prev => [...logs, ...prev]);
      
      onRefreshSession();
      toast.success("Your Oríki has been successfully saved to your sovereign identity profile!", "Ancestral Praise Bound");
    }
  };

  const handleGenerateAttire = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGeneratingAttire(true);
    toast.info("Connecting to DeltaOS and calling Aṣọ-Kàrà Master Weaver to design your virtual traditional attire... Please wait.", "Weaving Attire");

    try {
      const result = await generateYorubaAttireStyle(
        attireFamilyHistory,
        attireTraits,
        attireCategory
      );
      setAttireResult(result);
      toast.success(`Successfully designed your traditional ${result.yorubaName}!`, "Virtual Attire Designed");
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to design virtual attire: " + (err.message || err));
    } finally {
      setIsGeneratingAttire(false);
    }
  };

  const handleSaveAttire = (attireData: YorubaAttire) => {
    const users = getDbUsers();
    const userIdx = users.findIndex(u => u.id === currentUser.id);
    if (userIdx !== -1) {
      users[userIdx] = {
        ...users[userIdx],
        attire: attireData,
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem('ov_users', JSON.stringify(users));

      // Log to DeltaOS console
      const logs: TransactionStepLog[] = [
        { timestamp: new Date().toLocaleTimeString(), command: "BEGIN TRANSACTION;", status: "INFO", details: `Binding generated traditional attire to Citizen Passport: ${currentUser.displayName}.` },
        { timestamp: new Date().toLocaleTimeString(), command: `UPDATE users SET attire = json_bind(...) WHERE id='${currentUser.id}';`, status: "SUCCESS", details: `Wrote diacritized Yoruba attire configuration to local storage database.` },
        { timestamp: new Date().toLocaleTimeString(), command: "COMMIT;", status: "SUCCESS", details: "Virtual attire successfully bound to your passport." }
      ];
      setConsoleLogs(prev => [...logs, ...prev]);

      onRefreshSession();
      toast.success("Your traditional Yoruba attire has been bound to your sovereign profile!", "Attire Bound to Passport");
    }
  };

  const selectedMotif = getAvatarById(selectedAvatarId);

  // Fetch lists for accounts and linkage statuses
  const allUsers = getDbUsers();
  const allProviders = getDbProviders();
  const currentUserProviders = allProviders.filter(p => p.userId === currentUser.id);

  const handleGenerateBanner = async () => {
    setIsGeneratingBanner(true);
    toast.info("Connecting to DeltaOS and calling Imagen 3.0 to weave your banner art... Please wait.", "Synthesizing Art");
    
    try {
      const motifsNames = selectedMotifsForBanner.map(id => {
        const motif = getAvatarById(id);
        return `${motif.name} (${motif.meaning})`;
      });

      const generatedUrl = await generateProfileBanner(motifsNames, bannerPrompt);
      setBannerPreviewUrl(generatedUrl);
      toast.success("Your sacred Yoruba banner art has been successfully woven by the AI!", "Banner Art Summoned");
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to generate banner art: " + (err.message || err));
    } finally {
      setIsGeneratingBanner(false);
    }
  };

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      toast.error("Profile display name cannot be empty.", "Validation Error");
      return;
    }
    if (bio.length > 200) {
      toast.error("Bio is too long. Please keep it under 200 characters.", "Validation Error");
      return;
    }

    setIsSaving(true);
    
    setTimeout(() => {
      // Save changes back to our db list
      const users = getDbUsers();
      const userIdx = users.findIndex(u => u.id === currentUser.id);
      if (userIdx !== -1) {
        const updatedUser = {
          ...users[userIdx],
          displayName: displayName.trim(),
          bio: bio.trim(),
          avatarId: selectedAvatarId,
          customAvatarUrl: customAvatarUrl,
          bannerUrl: bannerPreviewUrl,
          updatedAt: new Date().toISOString()
        };
        users[userIdx] = updatedUser;
        localStorage.setItem('ov_users', JSON.stringify(users));
        saveUserToFirestore(updatedUser).catch(e => console.warn('Firestore user save warning:', e));
      }

      setIsSaving(false);
      onRefreshSession();
      toast.success(
        `Sovereign profile successfully updated on the OoduaVerse ledger!`,
        "OoduaID Updated"
      );
    }, 800);
  };

  // Perform Registration with multi-provider and atomic wallet binding
  const handleRegisterUser = async (e: React.FormEvent) => {
    e.preventDefault();

    if (regProvider === 'google' || regProvider === 'facebook' || regProvider === 'linkedin') {
      setIsRegistering(true);
      const capitalizedProvider = regProvider.charAt(0).toUpperCase() + regProvider.slice(1);
      toast.info(`Connecting to ${capitalizedProvider} Identity Hub... Opening OAuth popup...`, `${capitalizedProvider} Authentication`);
      try {
        let result: { user: any; accessToken: string } | null = null;
        if (regProvider === 'google') {
          result = await googleSignIn();
        } else if (regProvider === 'facebook') {
          result = await facebookSignIn();
        } else if (regProvider === 'linkedin') {
          result = await linkedinSignIn();
        }

        if (result) {
          const regResult = simulateAuthAndRegister({
            provider: regProvider,
            providerUserId: result.user.uid,
            email: result.user.email || `citizen-${result.user.uid.substring(0, 8)}@ooduaverse.org`,
            displayName: result.user.displayName || regDisplayName.trim() || `${capitalizedProvider} Citizen`,
            avatarId: regAvatarId,
            bio: regBio.trim() || "Sovereign explorer of the OoduaVerse."
          });

          setConsoleLogs(regResult.logs);
          setIsConsoleOpen(true);

          // Switch to the newly registered user
          localStorage.setItem('ov_active_user_id', regResult.user.id);
          onRefreshSession();

          // Clear registration fields
          setRegDisplayName('');
          setRegEmail('');
          setRegBio('');
          
          toast.success(
            `Citizen ${regResult.user.displayName} registered successfully via real ${capitalizedProvider} OAuth! Wallet bound at address ${regResult.wallet.address}`,
            "Registration Successful"
          );
        }
      } catch (err: any) {
        console.error(err);
        toast.error(`${capitalizedProvider} Auth aborted or failed: ` + err.message, "Registration Failed");
      } finally {
        setIsRegistering(false);
      }
    } else {
      if (!regDisplayName.trim()) {
        toast.error("Name cannot be empty.", "Validation Error");
        return;
      }
      if (!regEmail.trim() || !regEmail.includes('@')) {
        toast.error("Please enter a valid email address.", "Validation Error");
        return;
      }

      setIsRegistering(true);
      toast.info("Connecting to DeltaOS ledger... Executing ACID registration transaction block.", "Registering Citizen");

      setTimeout(() => {
        try {
          const providerUserId = `${regProvider}-id-${Math.floor(100000000000 + Math.random() * 900000000000)}`;
          
          const result = simulateAuthAndRegister({
            provider: regProvider,
            providerUserId,
            email: regEmail.trim(),
            displayName: regDisplayName.trim(),
            avatarId: regAvatarId,
            bio: regBio.trim() || "Sovereign explorer of the OoduaVerse."
          });

          setConsoleLogs(result.logs);
          setIsConsoleOpen(true);

          // Switch to the newly registered user
          localStorage.setItem('ov_active_user_id', result.user.id);
          onRefreshSession();

          // Clear registration fields
          setRegDisplayName('');
          setRegEmail('');
          setRegBio('');
          
          toast.success(
            `Citizen ${result.user.displayName} registered successfully! Wallet bound at address ${result.wallet.address}`,
            "Registration Successful"
          );
        } catch (err: any) {
          toast.error("Database constraint validation failed: " + err.message, "Transaction Failure");
        } finally {
          setIsRegistering(false);
        }
      }, 1200);
    }
  };

  // Perform Linking an additional OAuth provider to the current user
  const handleLinkProvider = async (provider: 'google' | 'facebook' | 'linkedin') => {
    const capitalizedProvider = provider.charAt(0).toUpperCase() + provider.slice(1);
    toast.info(`Initiating secure ${capitalizedProvider} Identity handshake...`, "Handshake Initiated");
    try {
      let result: { user: any; accessToken: string } | null = null;
      if (provider === 'google') {
        result = await googleSignIn();
      } else if (provider === 'facebook') {
        result = await facebookSignIn();
      } else if (provider === 'linkedin') {
        result = await linkedinSignIn();
      }

      if (result) {
        const providers = getDbProviders();
        const conflict = providers.find(p => p.provider === provider && p.userId !== currentUser.id);

        if (conflict) {
          toast.error(`Linking failed: This ${capitalizedProvider} account is already bound to another Citizen passport!`, "Integrity Conflict");
          return;
        }

        // Record logs
        const logs: TransactionStepLog[] = [
          { timestamp: new Date().toLocaleTimeString(), command: "BEGIN TRANSACTION;", status: "INFO", details: `Handshaking ${capitalizedProvider} OAuth provider linking.` },
          { timestamp: new Date().toLocaleTimeString(), command: `SELECT id FROM user_oauth_providers WHERE provider='${provider}' AND user_id='${currentUser.id}';`, status: "QUERY", details: "Verifying current linkage limits." },
          { timestamp: new Date().toLocaleTimeString(), command: `INSERT INTO user_oauth_providers (user_id, provider, provider_user_id) VALUES ('${currentUser.id}', '${provider}', '${result.user.uid}');`, status: "SUCCESS", details: `Linked additional ${capitalizedProvider} OAuth credentials securely.` },
          { timestamp: new Date().toLocaleTimeString(), command: "COMMIT;", status: "SUCCESS", details: "Sovereign multi-provider passport link consolidated." }
        ];

        setConsoleLogs(logs);
        setIsConsoleOpen(true);

        // Check if provider already exists for user
        const existing = providers.find(p => p.provider === provider && p.userId === currentUser.id);
        if (!existing) {
          providers.push({
            id: `provider-link-${Math.random().toString(36).substring(7)}`,
            userId: currentUser.id,
            provider,
            providerUserId: result.user.uid,
            accessToken: result.accessToken,
            refreshToken: null,
            tokenExpiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
            createdAt: new Date().toISOString()
          });
          localStorage.setItem('ov_providers', JSON.stringify(providers));
        }

        // Also, update current user email if desired
        const users = getDbUsers();
        const uIdx = users.findIndex(u => u.id === currentUser.id);
        if (uIdx !== -1) {
          users[uIdx].email = result.user.email || users[uIdx].email;
          localStorage.setItem('ov_users', JSON.stringify(users));
        }

        onRefreshSession();
        toast.success(`Consolidated your passport: ${capitalizedProvider} login is now active!`, "Social Login Linked");
      }
    } catch (err: any) {
      console.error(err);
      toast.error(`${capitalizedProvider} Handshake aborted or failed: ` + err.message, "Handshake Failed");
    }
  };

  // Switch Active Session
  const handleSwitchSession = (userId: string) => {
    localStorage.setItem('ov_active_user_id', userId);
    onRefreshSession();
    toast.success("Active sovereign passport loaded!", "Passport Switch");
  };

  return (
    <div className="animate-fade-in space-y-8 text-theme-primary">
      {/* Page Header */}
      <div>
        <h2 className="text-3xl font-bold text-theme-primary mb-1 font-display">Sovereign Passport Registry</h2>
        <p className="text-theme-secondary text-sm max-w-2xl">
          Register new citizens, bind secure O-Coin wallets, and manage multi-provider logins (Google, Facebook, LinkedIn) atop the immutable OoduaVerse ledger.
        </p>
      </div>

      {/* Sovereign Profile Banner & Avatar Hero Header */}
      <div className="relative rounded-2xl overflow-hidden border border-theme-border/80 bg-slate-950 shadow-xl group">
        {/* Banner Image / Gradient Fallback */}
        <div className="h-48 md:h-64 w-full relative bg-gradient-to-r from-indigo-950 via-slate-900 to-amber-950 flex items-center justify-center overflow-hidden">
          {bannerPreviewUrl ? (
            <img
              src={bannerPreviewUrl}
              alt="Sovereign AI Banner"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#eab308_1px,transparent_1px)] [background-size:20px_20px] flex items-center justify-center">
              <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-amber-500/50 to-transparent"></div>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>
          
          <div className="absolute top-4 right-4 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-theme-border/50 text-[10px] font-mono text-theme-accent uppercase tracking-wider">
            {bannerPreviewUrl ? "✨ AI Generated Banner" : "No Banner Configured"}
          </div>
        </div>

        {/* Profile Content Overlay */}
        <div className="absolute inset-x-0 bottom-0 p-6 flex flex-col sm:flex-row items-center sm:items-end gap-5 translate-y-2">
          {/* Floating Avatar */}
          <div 
            onClick={() => setIsCameraModalOpen(true)}
            title="Click to take camera profile picture"
            className="shrink-0 p-1.5 bg-slate-900 rounded-2xl shadow-2xl transform -translate-y-4 sm:translate-y-0 transition-all duration-500 hover:scale-105 border-2 relative overflow-hidden group/avatar cursor-pointer"
            style={{
              borderColor: currentUser.attire ? currentUser.attire.primaryColor : 'var(--color-theme-accent)',
              boxShadow: currentUser.attire ? `0 0 25px ${currentUser.attire.primaryColor}50` : undefined,
            }}
          >
            {customAvatarUrl ? (
              <img
                src={customAvatarUrl}
                alt={currentUser.displayName}
                className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-xl relative z-10"
              />
            ) : (
              selectedMotif.render("w-20 h-20 sm:w-24 sm:h-24 relative z-10")
            )}

            {/* Camera Overlay Badge */}
            <div className="absolute inset-0 bg-slate-950/75 opacity-0 group-hover/avatar:opacity-100 transition-opacity z-20 flex flex-col items-center justify-center text-amber-400 font-mono text-[10px] font-bold gap-0.5">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
              </svg>
              <span>CAMERA</span>
            </div>

            {currentUser.attire && (
              <>
                <div 
                  className="absolute inset-0 opacity-20 pointer-events-none mix-blend-color z-0"
                  style={{ background: `radial-gradient(circle, ${currentUser.attire.primaryColor} 0%, ${currentUser.attire.secondaryColor} 100%)` }}
                />
                <div 
                  className="absolute bottom-1.5 left-0 right-0 h-2.5 opacity-80 rotate-12 z-0"
                  style={{ backgroundColor: currentUser.attire.secondaryColor }}
                  title={`${currentUser.attire.name} sash`}
                />
                <div 
                  className="absolute bottom-0 left-0 right-0 h-1.5 opacity-95 -rotate-12 z-0"
                  style={{ backgroundColor: currentUser.attire.primaryColor }}
                  title={`${currentUser.attire.name} sash`}
                />
              </>
            )}
          </div>

          {/* Profile Name & Bio */}
          <div className="flex-1 text-center sm:text-left pb-2 space-y-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-white font-display tracking-wide drop-shadow-md">
                {currentUser.displayName}
              </h1>
              <span className="self-center sm:self-auto px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-widest uppercase bg-theme-accent/20 text-theme-accent border border-theme-accent/30 shadow-sm">
                {selectedMotif.name}
              </span>
            </div>
            <p className="text-slate-300 text-xs sm:text-sm max-w-2xl drop-shadow-md italic leading-relaxed">
              "{currentUser.bio || "No bio configured. Edit your narrative below to tell your story."}"
            </p>
          </div>
        </div>
      </div>

      {/* Sovereign Passport Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-950/90 border border-theme-border/80 rounded-2xl backdrop-blur-md shadow-xl sticky top-2 z-30">
        <button
          type="button"
          onClick={() => setActiveTab('passport')}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeTab === 'passport'
              ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 shadow-lg shadow-amber-500/20 font-black'
              : 'text-theme-secondary hover:text-white hover:bg-slate-900/60'
          }`}
        >
          <span>🎴</span>
          <span>Sovereign Passport</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('edit')}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeTab === 'edit'
              ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 shadow-lg shadow-amber-500/20 font-black'
              : 'text-theme-secondary hover:text-white hover:bg-slate-900/60'
          }`}
        >
          <span>✏️</span>
          <span>Customize Profile</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('culture')}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeTab === 'culture'
              ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 shadow-lg shadow-amber-500/20 font-black'
              : 'text-theme-secondary hover:text-white hover:bg-slate-900/60'
          }`}
        >
          <span>👑</span>
          <span>Cultural Studio</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('register')}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeTab === 'register'
              ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 shadow-lg shadow-amber-500/20 font-black'
              : 'text-theme-secondary hover:text-white hover:bg-slate-900/60'
          }`}
        >
          <span>📜</span>
          <span>Citizen Registry</span>
        </button>
      </div>

      {/* TAB 1: Sovereign Passport Overview */}
      {activeTab === 'passport' && (
        <div className="space-y-8 animate-fade-in">
          {/* Sovereign Rank System */}
          <SovereignRank currentUser={currentUser} activeWallet={activeWallet} />

          {/* User Cultural Achievements & Badges Showcase */}
          <AchievementBadges currentUser={currentUser} activeWallet={activeWallet} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN: OoduaID Card Display & Camera Shield */}
            <div className="lg:col-span-7 space-y-6">
              <h3 className="text-xs font-mono font-bold tracking-widest text-theme-accent uppercase">
                Active Sovereign Passport & Camera Shield
              </h3>

          {/* Premium Smart Card Layout */}
          <div className="relative w-full aspect-[1.586/1] bg-slate-950 rounded-2xl border border-theme-border/80 shadow-2xl overflow-hidden group select-none">
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#eab308_1px,transparent_1px)] [background-size:16px_16px]"></div>
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-theme-accent/15 rounded-full blur-3xl group-hover:bg-theme-accent/25 transition-all duration-700"></div>
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl"></div>

            {/* Microchip ornament */}
            <div className="absolute top-6 right-6 w-10 h-8 bg-gradient-to-br from-amber-400 to-amber-600 rounded-md border border-amber-300/30 flex flex-col justify-between p-1 shadow-inner opacity-80">
              <div className="flex justify-between">
                <span className="w-2.5 h-1.5 bg-slate-950/20 rounded-sm"></span>
                <span className="w-2.5 h-1.5 bg-slate-950/20 rounded-sm"></span>
              </div>
              <div className="h-0.5 bg-slate-950/25"></div>
              <div className="flex justify-between">
                <span className="w-2.5 h-1.5 bg-slate-950/20 rounded-sm"></span>
                <span className="w-2.5 h-1.5 bg-slate-950/20 rounded-sm"></span>
              </div>
            </div>

            <div className="absolute inset-0 p-6 flex flex-col justify-between z-10">
              {/* Header */}
              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-mono font-bold tracking-widest text-theme-accent uppercase">
                    OoduaID Passport
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span className="text-[9px] font-mono text-emerald-400 font-semibold tracking-wider">
                        LEDGER BOUND
                      </span>
                    </div>
                    {isBiometricVerified && (
                      <div className="flex items-center gap-1.5">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse"></span>
                        <span className="text-[9px] font-mono text-teal-300 font-semibold tracking-wider uppercase">
                          BIOMETRIC BOUND
                        </span>
                      </div>
                    )}
                    {currentUser.oriki && (
                      <div className="flex items-center gap-1.5">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                        <span className="text-[9px] font-mono text-amber-400 font-semibold tracking-wider uppercase">
                          Oríki Bound
                        </span>
                      </div>
                    )}
                    {currentUser.attire && (
                      <div className="flex items-center gap-1.5">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                        <span className="text-[9px] font-mono text-cyan-400 font-semibold tracking-wider uppercase">
                          {currentUser.attire.category} Bound
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <span className="font-display font-black text-xl text-theme-accent/40 tracking-wider">
                  O.V.
                </span>
              </div>

              {/* Middle Section with Avatar & Name */}
              <div className="flex items-center gap-4 py-3">
                <div 
                  className="shrink-0 p-1 bg-slate-900 rounded-xl shadow-lg transition-all duration-500 hover:rotate-6 border relative overflow-hidden"
                  style={{
                    borderColor: currentUser.attire ? currentUser.attire.primaryColor : 'var(--color-theme-border)',
                    boxShadow: currentUser.attire ? `0 0 15px ${currentUser.attire.primaryColor}30` : undefined,
                  }}
                >
                  {customAvatarUrl ? (
                    <img
                      src={customAvatarUrl}
                      alt={currentUser.displayName}
                      className="w-16 h-16 object-cover rounded-lg relative z-10"
                    />
                  ) : (
                    selectedMotif.render("w-16 h-16 relative z-10")
                  )}
                  {currentUser.attire && (
                    <div 
                      className="absolute inset-0 opacity-20 pointer-events-none mix-blend-color z-0"
                      style={{ background: `radial-gradient(circle, ${currentUser.attire.primaryColor} 0%, ${currentUser.attire.secondaryColor} 100%)` }}
                    />
                  )}
                </div>
                <div className="space-y-1 min-w-0">
                  <h4 className="text-lg font-bold text-white tracking-wide truncate">
                    {currentUser.displayName}
                  </h4>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-mono text-theme-accent border border-theme-accent/30 px-1.5 py-0.5 rounded bg-theme-accent/5">
                      {selectedMotif.name}
                    </span>
                    <span className="text-[9px] font-mono text-slate-400 italic">
                      {selectedMotif.meaning}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bio and metadata Footer */}
              <div className="border-t border-slate-800/80 pt-3 flex justify-between items-end gap-4">
                <div className="min-w-0 flex-1">
                  <span className="text-[8px] font-mono font-bold text-slate-500 uppercase block tracking-wider">
                    Sovereign Account
                  </span>
                  <p className="text-[10px] text-slate-300 leading-relaxed line-clamp-2 italic font-sans">
                    {currentUser.email}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[8px] font-mono font-bold text-slate-500 uppercase block tracking-wider">
                    Sovereign Key / Wallet
                  </span>
                  <span className="font-mono text-[9px] text-theme-accent tracking-wider font-semibold block" title={activeWallet.address}>
                    {activeWallet.address.substring(0, 6)}...{activeWallet.address.substring(activeWallet.address.length - 4)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* High Fidelity Biometric Camera Verification Shield Card */}
          <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border-2 border-emerald-500/40 rounded-2xl p-5 shadow-2xl space-y-4 relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-slate-950 border border-emerald-500/40 rounded-xl text-emerald-400 text-lg flex items-center justify-center shadow">
                  👁️
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white font-display uppercase tracking-wider">
                    Biometric Camera Liveness Shield
                  </h4>
                  <span className="text-[10px] text-slate-400 font-mono">
                    High-Value Sovereign Ledger Gate
                  </span>
                </div>
              </div>

              {isBiometricVerified ? (
                <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  VERIFIED
                </span>
              ) : (
                <span className="px-2.5 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider">
                  ACTION REQUIRED
                </span>
              )}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              Uses browser camera stream to verify physical presence & liveness. Mandated to authorize high-value transactions (&gt;50 O-Coins, Google Wallet & DeltaWallet Vault transfers).
            </p>

            {isBiometricVerified && biometricKey && (
              <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-[10px] font-mono space-y-1">
                <span className="text-slate-500 uppercase block">Active Biometric Hash Signature:</span>
                <span className="text-emerald-400 font-bold break-all block">{biometricKey}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsBiometricModalOpen(true)}
              className="w-full py-3 px-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 hover:from-emerald-500 hover:to-amber-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg cursor-pointer flex items-center justify-center space-x-2"
            >
              <span>👁️</span>
              <span>{isBiometricVerified ? 'Re-Verify Camera Liveness' : 'Perform Camera Biometric Verification'}</span>
            </button>
          </div>

          {/* Download Sovereign Identity Button */}
          <button
            id="download-sovereign-id-btn"
            onClick={() => {
              try {
                downloadSovereignIdentityPDF(currentUser, activeWallet);
                toast.success("Downloading your stylized, printable Sovereign Identity Passport & Spiritual Ledger Card!", "Passport Exported");
              } catch (err: any) {
                console.error(err);
                toast.error("Failed to generate PDF passport card: " + err.message, "Export Failed");
              }
            }}
            className="w-full py-3 px-4 bg-gradient-to-r from-amber-500/10 via-yellow-500/20 to-amber-500/10 hover:from-amber-500/25 hover:via-yellow-500/35 hover:to-amber-500/25 text-theme-accent border border-theme-accent/30 hover:border-theme-accent/60 font-mono font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2.5 shadow-md hover:shadow-lg cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="w-4 h-4 animate-pulse text-theme-accent"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            <span>Download Sovereign Identity / Àpótí Ìdánimọ̀</span>
          </button>
        </div>

        {/* RIGHT COLUMN: Connected Logins & Account Switcher */}
        <div className="lg:col-span-5 space-y-6">
          {/* Connected Logins Status & Actions */}
          <div className="bg-theme-card border border-theme-border p-4 rounded-xl space-y-4">
            <h4 className="text-xs font-mono font-bold tracking-wider text-theme-secondary uppercase border-b border-theme-border/60 pb-2 flex justify-between items-center">
              <span>Linked Social Provider Handshakes</span>
              <span className="text-[9px] font-normal lowercase text-theme-accent">1 Singular user ID</span>
            </h4>
            
            <div className="space-y-2.5">
              {(['google', 'facebook', 'linkedin'] as const).map(pName => {
                const isLinked = currentUserProviders.some(cp => cp.provider === pName);
                return (
                  <div key={pName} className="flex items-center justify-between p-2 bg-theme-main/40 border border-theme-border/50 rounded-lg text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${
                        pName === 'google' ? 'bg-red-500' : pName === 'facebook' ? 'bg-blue-600' : 'bg-cyan-700'
                      }`} />
                      <span className="font-mono font-bold capitalize">{pName} Login</span>
                    </div>
                    {isLinked ? (
                      <span className="flex items-center gap-1 text-emerald-400 font-mono text-[10px] font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        ✓ VERIFIED LINK
                      </span>
                    ) : (
                      <button 
                        onClick={() => handleLinkProvider(pName)}
                        className="text-[10px] font-semibold text-slate-950 bg-theme-accent hover:bg-theme-accent/80 px-2 py-1 rounded cursor-pointer transition-all"
                      >
                        Link Account
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Account Switcher */}
          <div className="bg-theme-card border border-theme-border p-4 rounded-xl space-y-3">
            <h4 className="text-xs font-mono font-bold tracking-wider text-theme-secondary uppercase">
              Switch Citizen Passport
            </h4>
            
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {allUsers.map((u) => {
                const isCurrent = u.id === currentUser.id;
                const m = getAvatarById(u.avatarId);
                const w = getDbWallets().find(wallet => wallet.userId === u.id);
                return (
                  <button
                    key={u.id}
                    onClick={() => handleSwitchSession(u.id)}
                    className={`w-full p-2.5 rounded-lg border text-left transition-all flex items-center justify-between cursor-pointer ${
                      isCurrent
                        ? 'bg-theme-accent/5 border-theme-accent'
                        : 'bg-theme-main/30 border-theme-border/40 hover:border-theme-border/80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-0.5 bg-slate-900 border border-theme-border rounded-md shrink-0">
                        {m.render("w-7 h-7")}
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-white block truncate">{u.displayName}</span>
                        <span className="text-[10px] text-theme-secondary block truncate font-mono">{u.email}</span>
                      </div>
                    </div>
                    
                    <div className="text-right shrink-0">
                      <span className="text-[10px] font-mono font-bold text-yellow-400 block">
                        {w ? formatLedgerDisplay(w.balance, 2) : "0.00"}
                      </span>
                      <span className="text-[8px] font-mono text-theme-secondary uppercase block">
                        O-Coins
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )}

      {/* TAB 2: Customize Profile & Banner Art */}
      {activeTab === 'edit' && (
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
          {/* Customize Profile form */}
          <form onSubmit={handleUpdateProfile} className="bg-theme-card border border-theme-border p-6 rounded-2xl shadow-xl space-y-5">
            <h3 className="text-lg font-bold text-theme-primary font-display border-b border-theme-border/60 pb-3 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5 text-theme-accent animate-spin-slow">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12a7.5 7.5 0 0015 0m-15 0a7.5 7.5 0 1115 0m-15 0H3m16.5 0H21m-1.5 0H12m-8.457 3.077l1.41-.513m14.095-5.13l1.41-.513M5.106 17.785l1.15-.827m11.379-8.16l1.15-.827M8.14 21.27l.707-1.03m7.74-.808l.707-1.03M12 3v1.5m0 15V21m4.733-4.061l-1.09-1.09m-9.429-1.11l-1.09-1.09m14.062-3.077l-1.41.513M3.905 16.21l-1.41.513M20.13 17.785l-1.15-.827M5.106 6.215l1.15.827M8.14 2.73l.707 1.03m7.74 8.27l.707 1.03" />
              </svg>
              <span>Sovereign ID Customizer</span>
            </h3>

            {/* Display Name */}
            <div className="space-y-1.5">
              <label htmlFor="displayName" className="block text-xs font-mono font-bold tracking-wider text-theme-secondary uppercase">
                Citizen Name / Signature
              </label>
              <input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={30}
                placeholder="e.g. Adéolá Akínwándé"
                className="w-full px-4 py-2.5 bg-theme-main border border-theme-border/80 focus:border-theme-accent rounded-xl text-theme-primary text-sm focus:outline-none transition-all"
              />
              <p className="text-[10px] text-theme-secondary">
                Your primary visible name across OoduaVerse discussions and marketplace transactions.
              </p>
            </div>

            {/* Bio */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label htmlFor="bio" className="block text-xs font-mono font-bold tracking-wider text-theme-secondary uppercase">
                  Sovereign Bio
                </label>
                <span className="text-[10px] font-mono text-theme-secondary">
                  {bio.length}/200
                </span>
              </div>
              <textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={200}
                rows={3}
                placeholder="Share your lineage, craft, or alignment in the OoduaVerse..."
                className="w-full px-4 py-2.5 bg-theme-main border border-theme-border/80 focus:border-theme-accent rounded-xl text-theme-primary text-sm focus:outline-none transition-all resize-none leading-relaxed"
              />
              <p className="text-[10px] text-theme-secondary">
                A brief overview of your purpose. Summarized onto your smart card overlay.
              </p>
            </div>

            {/* Camera Profile Picture Section */}
            <div className="bg-theme-main/40 border border-theme-border/80 p-4 rounded-xl space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <label className="block text-xs font-mono font-bold tracking-wider text-theme-secondary uppercase">
                    Profile Picture (Camera / Storage)
                  </label>
                  <p className="text-[10px] text-theme-secondary">
                    Snap a real photo with your device camera, persisted to Firebase Storage.
                  </p>
                </div>
                {customAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomAvatarUrl(undefined);
                      handlePhotoSaved('');
                      toast.info('Reverted to ancestral motif avatar.', 'Avatar Reset');
                    }}
                    className="text-[10px] font-mono text-red-400 hover:text-red-300 underline cursor-pointer"
                  >
                    Remove Photo
                  </button>
                )}
              </div>

              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl p-0.5 bg-slate-900 border-2 border-theme-accent shrink-0 overflow-hidden relative">
                  {customAvatarUrl ? (
                    <img
                      src={customAvatarUrl}
                      alt="Custom Camera Avatar"
                      className="w-full h-full object-cover rounded-lg"
                    />
                  ) : (
                    selectedMotif.render("w-full h-full")
                  )}
                </div>

                <div className="flex-1 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setIsCameraModalOpen(true)}
                    className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
                    </svg>
                    <span>Update Profile Picture with Camera</span>
                  </button>
                  <p className="text-[10px] text-slate-400 font-mono text-center">
                    {customAvatarUrl ? "✓ Custom photo active (Firebase Storage)" : "Using ancestral SVG motif"}
                  </p>
                </div>
              </div>
            </div>

            {/* Cultural Motif Avatar Selection Grid */}
            <div className="space-y-3">
              <label className="block text-xs font-mono font-bold tracking-wider text-theme-secondary uppercase">
                Select Your Ancestral Motif (Avatar)
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CULTURAL_MOTIFS.map((motif) => {
                  const isSelected = selectedAvatarId === motif.id;
                  return (
                    <button
                      type="button"
                      key={motif.id}
                      onClick={() => setSelectedAvatarId(motif.id)}
                      className={`p-3.5 rounded-xl border text-left transition-all duration-300 flex items-start gap-3 group/item cursor-pointer ${
                        isSelected
                          ? 'bg-theme-accent/5 border-theme-accent shadow-md shadow-theme-accent/5'
                          : 'bg-theme-main/30 border-theme-border/60 hover:bg-theme-main/60 hover:border-theme-border'
                      }`}
                    >
                      {/* Avatar Render */}
                      <div className="shrink-0 p-1 bg-slate-900 border border-theme-border rounded-lg group-hover/item:scale-105 transition-transform duration-300">
                        {motif.render("w-10 h-10")}
                      </div>

                      {/* Motif Info */}
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-xs font-bold transition-colors ${
                            isSelected ? 'text-theme-accent' : 'text-theme-primary'
                          }`}>
                            {motif.name}
                          </span>
                          {isSelected && (
                            <span className="h-1.5 w-1.5 rounded-full bg-theme-accent animate-ping"></span>
                          )}
                        </div>
                        <span className="text-[9px] font-mono text-theme-accent uppercase font-semibold block tracking-wider">
                          {motif.meaning}
                        </span>
                        <p className="text-[10px] text-theme-secondary leading-relaxed line-clamp-2">
                          {motif.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* AI Banner Art Generator Section */}
            <div className="pt-5 border-t border-theme-border/60 space-y-4">
              <div>
                <h4 className="text-sm font-bold text-theme-primary font-display flex items-center gap-2">
                  <span className="text-theme-accent">✨</span>
                  <span>AI Personal Profile Banner Generator</span>
                </h4>
                <p className="text-[11px] text-theme-secondary mt-0.5">
                  Weave unique, personalized panoramic banner art based on traditional Yoruba artistic motifs. Summoned via DeltaOS and Imagen.
                </p>
              </div>

              {/* Multi-select Motif Checkboxes */}
              <div className="space-y-2">
                <label className="block text-[10px] font-mono font-bold tracking-wider text-theme-secondary uppercase">
                  Select Favorite Motifs to Weave (Choose 1 or more)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CULTURAL_MOTIFS.map((motif) => {
                    const isChecked = selectedMotifsForBanner.includes(motif.id);
                    return (
                      <button
                        type="button"
                        key={`banner-motif-${motif.id}`}
                        onClick={() => {
                          if (isChecked) {
                            if (selectedMotifsForBanner.length > 1) {
                              setSelectedMotifsForBanner(selectedMotifsForBanner.filter(id => id !== motif.id));
                            } else {
                              toast.error("You must select at least one motif to generate the banner art.", "Selection Limit");
                            }
                          } else {
                            setSelectedMotifsForBanner([...selectedMotifsForBanner, motif.id]);
                          }
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                          isChecked
                            ? 'bg-theme-accent/5 border-theme-accent'
                            : 'bg-theme-main/30 border-theme-border/40 hover:border-theme-border'
                        }`}
                      >
                        <div className="shrink-0 p-1 bg-slate-900 border border-theme-border rounded-lg">
                          {motif.render("w-7 h-7")}
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-theme-primary block truncate leading-tight">
                            {motif.name}
                          </span>
                          <span className="text-[9px] font-mono text-theme-accent block leading-none mt-0.5">
                            {motif.meaning}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Prompt Input */}
              <div className="space-y-1.5">
                <label htmlFor="bannerStyle" className="block text-[10px] font-mono font-bold tracking-wider text-theme-secondary uppercase">
                  Custom Style / Prompt Instructions
                </label>
                <input
                  id="bannerStyle"
                  type="text"
                  value={bannerPrompt}
                  onChange={(e) => setBannerPrompt(e.target.value)}
                  placeholder="e.g. cybernetic neon highlights, gold accents, warm watercolor sunset background"
                  className="w-full px-3 py-2 bg-theme-main border border-theme-border/80 focus:border-theme-accent rounded-xl text-theme-primary text-xs focus:outline-none transition-all"
                />
                <p className="text-[9px] text-theme-secondary">
                  Specify colors, lighting, art style, or other descriptors to personalize your banner.
                </p>
              </div>

              {/* Generate Trigger Button */}
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={isGeneratingBanner}
                  onClick={handleGenerateBanner}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                >
                  {isGeneratingBanner ? (
                    <>
                      <svg className="animate-spin h-3.5 w-3.5 text-slate-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>DeltaOS weaving art...</span>
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 21l8.982-11.795m0 0L18 3l-8.982 11.795m0 0l-1.018 1.018" />
                      </svg>
                      <span>Weave Banner Art</span>
                    </>
                  )}
                </button>

                {bannerPreviewUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setBannerPreviewUrl(undefined);
                      toast.success("Banner cleared. Remember to save to persist changes.");
                    }}
                    className="px-3 py-2 bg-theme-main border border-theme-border text-theme-secondary hover:text-red-400 hover:border-red-500/40 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                    title="Remove Banner"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Save Buttons */}
            <div className="pt-4 border-t border-theme-border/60 flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="w-full sm:w-auto px-6 py-3 bg-theme-accent text-slate-950 font-bold text-xs uppercase tracking-widest rounded-xl hover:bg-theme-accent/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-theme-accent/15 cursor-pointer disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-slate-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>BINDING TO LEDGER...</span>
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0110 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0114 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
                    </svg>
                    <span>SAVE SOVEREIGN PASS</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: Cultural Studio (Oríki Poetry & Virtual Attire) */}
      {activeTab === 'culture' && (
        <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
          {/* Oríki Ancestral Praise Poetry Generator Card */}
          <div id="oriki-generator-section" className="bg-theme-card border border-theme-border p-6 rounded-2xl shadow-xl space-y-6">
            <div className="flex items-center gap-3 border-b border-theme-border/60 pb-4">
              <div className="p-2.5 bg-amber-500/10 text-amber-400 rounded-lg">
                {/* Drum/music traditional icon */}
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 9l10.5-3m0 0L21 8.25M19.5 6C13.701 6 9 10.701 9 16.5v3m0-13.5L4.5 12m0 0a3 3 0 100 6h15a3 3 0 100-6M4.5 12h15" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-semibold tracking-wide uppercase text-theme-primary">
                  Oríki Ancestral Praise
                </h3>
                <p className="text-[11px] text-theme-secondary">
                  Weave traditional praise poetry to honor your name and family roots
                </p>
              </div>
            </div>

            {/* Saved Oríki Display (If exists) */}
            {orikiResult ? (
              <div className="space-y-4 border border-amber-500/20 bg-slate-950/40 p-5 rounded-xl">
                <div className="flex justify-between items-center pb-2 border-b border-amber-500/10">
                  <span className="text-[10px] font-bold tracking-widest text-amber-500 uppercase flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                    Active Ancestral Praise (Oríki)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleChantOriki(orikiResult.yorubaText)}
                      disabled={isChanting && !audioSourceRef.current}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isChanting
                          ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20'
                          : 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/20'
                      }`}
                    >
                      {isChanting ? (
                        <>
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 animate-pulse">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5" />
                          </svg>
                          <span>Stop Chant</span>
                        </>
                      ) : (
                        <>
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
                          </svg>
                          <span>Chant Praise</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="py-2">
                  {/* The Yorùbá Text with high-fidelity, large diacritized poetry */}
                  <div className="font-serif italic text-base sm:text-lg text-amber-100 text-center leading-relaxed whitespace-pre-line tracking-wide py-3 px-4 bg-slate-950/60 rounded-xl border border-amber-500/10">
                    {orikiResult.yorubaText}
                  </div>
                </div>

                {/* English translation */}
                <div className="text-xs text-slate-300 italic text-center leading-relaxed px-4 py-2 border-t border-theme-border/30">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 not-italic font-bold mb-1">Poetic Translation</p>
                  "{orikiResult.englishTranslation}"
                </div>

                {/* Lineage metaphors / cultural details */}
                {orikiResult.lineageReferences && orikiResult.lineageReferences.length > 0 && (
                  <div className="pt-3 border-t border-theme-border/30">
                    <h4 className="text-[10px] font-bold text-amber-500/80 uppercase tracking-wider mb-2">Ancestral & Lineage Metaphors Explained</h4>
                    <ul className="space-y-1.5">
                      {orikiResult.lineageReferences.map((ref, idx) => (
                        <li key={idx} className="text-[11px] text-theme-secondary flex items-start gap-2">
                          <span className="text-amber-500/60 mt-0.5">•</span>
                          <span>{ref}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Pronunciation performance guide */}
                {orikiResult.pronunciationTips && (
                  <div className="pt-3 border-t border-theme-border/30 bg-amber-500/5 p-3 rounded-lg border border-amber-500/10">
                    <h4 className="text-[10px] font-bold text-amber-500/80 uppercase tracking-wider mb-1 flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3 h-3 text-amber-500">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      Performance & Chanting Guide
                    </h4>
                    <p className="text-[11px] text-theme-secondary leading-relaxed italic">
                      {orikiResult.pronunciationTips}
                    </p>
                  </div>
                )}

                {/* Save Draft Notification & Button */}
                {(!currentUser.oriki || currentUser.oriki.yorubaText !== orikiResult.yorubaText) && (
                  <div className="pt-4 border-t border-theme-border/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <p className="text-[10px] text-yellow-500 italic">
                      * This generated Oríki is currently a draft. Save to bind it to your Sovereign Passport.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSaveOriki(orikiResult)}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/20"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                      <span>Save to Passport</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center border border-dashed border-theme-border p-8 rounded-xl text-center bg-theme-main/20">
                <div className="w-12 h-12 rounded-full bg-theme-main flex items-center justify-center text-theme-secondary mb-3">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 01-2.25 2.25M16.5 7.5V18a2.25 2.25 0 002.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 002.25 2.25h13.5M6 7.5h3v3H6v-3z" />
                  </svg>
                </div>
                <h4 className="text-xs font-semibold text-theme-primary mb-1">No Saved Ancestral Praise</h4>
                <p className="text-[11px] text-theme-secondary max-w-sm mb-4">
                  In Yoruba tradition, your Oríki is a sacred mirror of your ancestry, calling forth the greatness of your spirit. Weave your personalized praise poetry below.
                </p>
              </div>
            )}

            {/* Generator Form */}
            <form onSubmit={handleGenerateOriki} className="space-y-4 pt-4 border-t border-theme-border/60">
              <h4 className="text-xs font-bold text-theme-primary uppercase tracking-wide">
                {orikiResult ? "Weave a Different Praise" : "Weave Your Personalized Oríki"}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Name field */}
                <div>
                  <label className="block text-[11px] font-semibold text-theme-secondary uppercase tracking-wider mb-1.5">
                    Target Name <span className="text-amber-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={orikiName}
                    onChange={(e) => setOrikiName(e.target.value)}
                    placeholder="e.g. Adéolá Akínwándé"
                    className="w-full bg-theme-main border border-theme-border/80 rounded-xl px-3 py-2.5 text-xs text-theme-primary focus:outline-none focus:border-amber-500/50 transition-all placeholder:text-theme-secondary/40 font-medium"
                  />
                </div>

                {/* Ancestral Hometown/Lineage field */}
                <div>
                  <label className="block text-[11px] font-semibold text-theme-secondary uppercase tracking-wider mb-1.5">
                    Family Lineage / Hometown Origin
                  </label>
                  <input
                    type="text"
                    value={orikiFamilyHistory}
                    onChange={(e) => setOrikiFamilyHistory(e.target.value)}
                    placeholder="e.g. Oyo, Ibadan, Onikoyi (Warrior), Balogun"
                    className="w-full bg-theme-main border border-theme-border/80 rounded-xl px-3 py-2.5 text-xs text-theme-primary focus:outline-none focus:border-amber-500/50 transition-all placeholder:text-theme-secondary/40 font-medium"
                  />
                </div>
              </div>

                {/* Personal Virtues/Traits */}
                <div>
                  <label className="block text-[11px] font-semibold text-theme-secondary uppercase tracking-wider mb-1.5">
                    Personal Virtues / Attributes to Emphasize
                  </label>
                  <input
                    type="text"
                    value={orikiTraits}
                    onChange={(e) => setOrikiTraits(e.target.value)}
                    placeholder="e.g. wisdom, bravery, resilience, generosity, leadership"
                    className="w-full bg-theme-main border border-theme-border/80 rounded-xl px-3 py-2.5 text-xs text-theme-primary focus:outline-none focus:border-amber-500/50 transition-all placeholder:text-theme-secondary/40 font-medium"
                  />
                  <p className="text-[10px] text-theme-secondary mt-1 italic">
                    The bard will weave these qualities using ancient Yoruba symbols (like elephant, eagle, gold, or flowing water).
                  </p>
                </div>

              {/* Action Trigger */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isGeneratingOriki}
                  className="w-full px-5 py-3 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-slate-950 font-bold text-xs uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 cursor-pointer disabled:opacity-50"
                >
                  {isGeneratingOriki ? (
                    <>
                      {/* Ancient Spinning Loader */}
                      <svg className="animate-spin h-4 w-4 text-slate-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Royal Bard Weaving Praise...</span>
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 21l8.982-11.795m0 0L18 3l-8.982 11.795m0 0l-1.018 1.018" />
                      </svg>
                      <span>Craft Personalized Praise (Oríki)</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Virtual Attire Studio Card */}
          <div id="virtual-attire-section" className="bg-theme-card border border-theme-border p-6 rounded-2xl shadow-xl space-y-6 mt-8">
            <div className="flex items-center gap-3 border-b border-theme-border/60 pb-4">
              <div className="p-2.5 bg-cyan-500/10 text-cyan-400 rounded-lg">
                {/* Wardrobe/Sparkles icon */}
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.343 7.2h-2.222V4.8a1.8 1.8 0 0 0-1.8-1.8H8.681a1.8 1.8 0 0 0-1.8 1.8v2.4H4.657C3.19 7.2 2 8.358 2 9.789v8.422C2 19.642 3.19 20.8 4.657 20.8h10.686c1.467 0 2.657-1.158 2.657-2.589V9.789C18 8.358 16.81 7.2 15.343 7.2Zm-6.662-2.4h2.44v2.4h-2.44V4.8Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="m11.5 13.5 1.5 1.5 3-3" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-semibold tracking-wide uppercase text-theme-primary">
                  AI Virtual Attire Studio
                </h3>
                <p className="text-[11px] text-theme-secondary">
                  Weave and preview traditional Yoruba outfits based on your lineage
                </p>
              </div>
            </div>

            {/* Saved or active attire result presentation */}
            {attireResult ? (
              <div className="space-y-4 border border-cyan-500/20 bg-slate-950/40 p-5 rounded-xl">
                <div className="flex justify-between items-center pb-2 border-b border-cyan-500/10">
                  <span className="text-[10px] font-bold tracking-widest text-cyan-400 uppercase flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                    Active Traditional Outfit
                  </span>
                  <span className="text-[9px] font-mono bg-cyan-400/10 text-cyan-300 border border-cyan-400/20 px-2 py-0.5 rounded-full">
                    {attireResult.category}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center py-2">
                  {/* Visual Dressing Room Preview Frame */}
                  <div className="md:col-span-4 flex flex-col items-center justify-center p-4 bg-slate-950/70 border border-theme-border rounded-xl relative overflow-hidden h-44">
                    <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#06b6d4_1px,transparent_1px)] [background-size:12px_12px]" />
                    
                    {/* Glowing holographic ring */}
                    <div 
                      className="relative p-3.5 rounded-2xl border-2 transition-all duration-700 flex items-center justify-center z-10"
                      style={{
                        borderColor: attireResult.primaryColor,
                        boxShadow: `0 0 20px ${attireResult.primaryColor}50`,
                        backgroundColor: `${attireResult.primaryColor}10`
                      }}
                    >
                      {selectedMotif.render("w-16 h-16 relative z-10")}
                      
                      {/* Interactive overlay colors */}
                      <div 
                        className="absolute inset-0 opacity-20 pointer-events-none mix-blend-color z-0 rounded-xl"
                        style={{ background: `radial-gradient(circle, ${attireResult.primaryColor} 0%, ${attireResult.secondaryColor} 100%)` }}
                      />
                      {/* Styled decorative sashes on avatar preview inside dressing room */}
                      <div 
                        className="absolute bottom-1 left-0 right-0 h-2 opacity-80 rotate-12 z-0"
                        style={{ backgroundColor: attireResult.secondaryColor }}
                      />
                      <div 
                        className="absolute bottom-0 left-0 right-0 h-1.5 opacity-95 -rotate-12 z-0"
                        style={{ backgroundColor: attireResult.primaryColor }}
                      />
                    </div>
                    
                    {/* Hologram scanline */}
                    <div className="absolute inset-x-0 h-0.5 bg-cyan-500/20 top-0 animate-bounce pointer-events-none" />
                    
                    <span className="text-[9px] font-mono text-cyan-400 mt-3 uppercase tracking-widest font-bold">
                      Holographic Model
                    </span>
                  </div>

                  {/* Detailed Textile Metadata */}
                  <div className="md:col-span-8 space-y-3">
                    <div>
                      <h4 className="text-sm font-bold text-cyan-100 flex items-center gap-1.5">
                        {attireResult.name}
                        <span className="text-xs text-theme-secondary font-serif italic">({attireResult.yorubaName})</span>
                      </h4>
                      <p className="text-[11px] text-theme-secondary mt-0.5 leading-relaxed">
                        {attireResult.culturalSignificance}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                      <div className="bg-slate-900/60 p-2 rounded border border-theme-border/40">
                        <span className="text-theme-secondary uppercase block mb-1">Weave Palette</span>
                        <div className="flex gap-1.5 items-center">
                          <div className="w-3.5 h-3.5 rounded-full border border-white/20" style={{ backgroundColor: attireResult.primaryColor }} title={attireResult.primaryColor} />
                          <div className="w-3.5 h-3.5 rounded-full border border-white/20" style={{ backgroundColor: attireResult.secondaryColor }} title={attireResult.secondaryColor} />
                          <span className="text-[9px] text-theme-primary">{attireResult.primaryColor} / {attireResult.secondaryColor}</span>
                        </div>
                      </div>

                      <div className="bg-slate-900/60 p-2 rounded border border-theme-border/40">
                        <span className="text-theme-secondary uppercase block mb-1">Textile Pattern</span>
                        <span className="text-theme-primary block truncate">{attireResult.textilePattern}</span>
                      </div>

                      <div className="bg-slate-900/60 p-2 rounded border border-theme-border/40">
                        <span className="text-theme-secondary uppercase block mb-1">Traditional Headgear</span>
                        <span className="text-theme-primary block truncate">{attireResult.headgear}</span>
                      </div>

                      <div className="bg-slate-900/60 p-2 rounded border border-theme-border/40">
                        <span className="text-theme-secondary uppercase block mb-1">Accessories</span>
                        <span className="text-theme-primary block truncate">{attireResult.ornaments.join(', ')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Save Draft Button */}
                {(!currentUser.attire || currentUser.attire.name !== attireResult.name) && (
                  <div className="pt-4 border-t border-theme-border/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <p className="text-[10px] text-cyan-400 italic">
                      * This designed attire is currently a draft. Save to bind it to your Sovereign Passport.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSaveAttire(attireResult)}
                      className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-cyan-500/20"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                      <span>Bind Attire to Passport</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center border border-dashed border-theme-border p-8 rounded-xl text-center bg-theme-main/20">
                <div className="w-12 h-12 rounded-full bg-theme-main flex items-center justify-center text-theme-secondary mb-3">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.343 7.2h-2.222V4.8a1.8 1.8 0 0 0-1.8-1.8H8.681a1.8 1.8 0 0 0-1.8 1.8v2.4H4.657C3.19 7.2 2 8.358 2 9.789v8.422C2 19.642 3.19 20.8 4.657 20.8h10.686c1.467 0 2.657-1.158 2.657-2.589V9.789C18 8.358 16.81 7.2 15.343 7.2m-10.686 0h10.686M8.682 7.2V4.8m2.44 2.4V4.8" />
                  </svg>
                </div>
                <h4 className="text-xs font-semibold text-theme-primary mb-1">No Active Attire Styled</h4>
                <p className="text-[11px] text-theme-secondary max-w-sm mb-4">
                  Styling your profile with Yoruba traditional fabrics like Aṣọ Òkè or royal Agbádá honors the royalty in your blood. Custom weave your virtual outfit below.
                </p>
              </div>
            )}

            {/* Attire Generator Form */}
            <form onSubmit={handleGenerateAttire} className="space-y-4 pt-4 border-t border-theme-border/60">
              <h4 className="text-xs font-bold text-theme-primary uppercase tracking-wide">
                {attireResult ? "Weave a Different Outfit" : "Weave Traditional Royal Attire"}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Outfit Category Selection */}
                <div>
                  <label className="block text-[11px] font-semibold text-theme-secondary uppercase tracking-wider mb-1.5">
                    Select Outfit Category <span className="text-cyan-400">*</span>
                  </label>
                  <select
                    value={attireCategory}
                    onChange={(e) => setAttireCategory(e.target.value as any)}
                    className="w-full bg-theme-main border border-theme-border/80 rounded-xl px-3 py-2.5 text-xs text-theme-primary focus:outline-none focus:border-cyan-500/50 transition-all font-medium"
                  >
                    <option value="Aṣọ Òkè">Aṣọ Òkè (Prestige Woven Cloth)</option>
                    <option value="Agbádá">Agbádá (Male/Unisex Grand Robe)</option>
                    <option value="Ìró àti Bùbá">Ìró àti Bùbá (Female/Unisex Elegant Wrap)</option>
                    <option value="Dansiki">Dansiki (Embroidered Royal Tunic)</option>
                  </select>
                </div>

                {/* Lineage Hometown/Family Origin (prepopulated) */}
                <div>
                  <label className="block text-[11px] font-semibold text-theme-secondary uppercase tracking-wider mb-1.5">
                    Family Lineage / Hometown Origin
                  </label>
                  <input
                    type="text"
                    value={attireFamilyHistory}
                    onChange={(e) => setAttireFamilyHistory(e.target.value)}
                    placeholder="e.g. Oyo Kingdom, Ibadan Warriors, Oshogbo Dyeing Guild"
                    className="w-full bg-theme-main border border-theme-border/80 rounded-xl px-3 py-2.5 text-xs text-theme-primary focus:outline-none focus:border-cyan-500/50 transition-all placeholder:text-theme-secondary/40 font-medium"
                  />
                </div>
              </div>

              {/* Personal Virtues/Traits */}
              <div>
                <label className="block text-[11px] font-semibold text-theme-secondary uppercase tracking-wider mb-1.5">
                  Personal Virtues / Lineage Attributes to Dye
                </label>
                <input
                  type="text"
                  value={attireTraits}
                  onChange={(e) => setAttireTraits(e.target.value)}
                  placeholder="e.g. royalty, wisdom, creativity, agricultural wealth, ocean depth"
                  className="w-full bg-theme-main border border-theme-border/80 rounded-xl px-3 py-2.5 text-xs text-theme-primary focus:outline-none focus:border-cyan-500/50 transition-all placeholder:text-theme-secondary/40 font-medium"
                />
                <p className="text-[10px] text-theme-secondary mt-1 italic">
                  Traditional master dyers translate qualities into precise natural pigments (such as Indigo/Ẹlú, Camwood/Osùn, or Terracotta/Ala).
                </p>
              </div>

              {/* Action Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isGeneratingAttire}
                  className="w-full px-5 py-3 bg-gradient-to-r from-cyan-500 to-teal-400 hover:from-cyan-600 hover:to-teal-500 text-slate-950 font-bold text-xs uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/10 cursor-pointer disabled:opacity-50"
                >
                  {isGeneratingAttire ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-slate-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Aṣọ-Kàrà Master Weaver weaving...</span>
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 21l8.982-11.795m0 0L18 3l-8.982 11.795m0 0l-1.018 1.018" />
                      </svg>
                      <span>Style & Dye Virtual Attire</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 4: Citizen Registry & Ledger Console */}
      {activeTab === 'register' && (
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
          {/* Registration Form: Become a Citizen */}
          <div className="bg-theme-card border border-theme-border p-6 rounded-2xl shadow-xl space-y-5">
            <h3 className="text-lg font-bold text-theme-primary font-display border-b border-theme-border/60 pb-3 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5 text-theme-accent">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-9-3.5a3 3 0 11-6 0 3 3 0 016 0zM9 16.5a9 9 0 00-9 9h18a9 9 0 00-9-9z" />
                </svg>
                <span>Register New Citizen (Sovereign Bind)</span>
              </span>
              <span className="text-[10px] bg-theme-accent/20 text-theme-accent border border-theme-accent/30 px-2 py-0.5 rounded-full font-mono uppercase tracking-wider">
                Atomic Ledger Link
              </span>
            </h3>

            {/* Google Unverified App Resolution Guide */}
            <div className="bg-amber-950/30 border border-amber-500/30 p-3.5 rounded-xl flex items-start gap-3 text-xs">
              <span className="text-amber-400 text-lg shrink-0">🛡️</span>
              <div className="space-y-1">
                <p className="font-bold text-amber-300 font-mono text-[11px] uppercase tracking-wider">
                  Google Auth Guidance: Unverified App Warning Resolution
                </p>
                <p className="text-slate-300 leading-relaxed text-[11px]">
                  Standard sign-in now uses <strong>non-sensitive basic profile scopes</strong> to avoid Google's restricted scope flags. If Google displays <em>"Google hasn't verified this app"</em> during testing:
                </p>
                <ol className="list-decimal list-inside text-amber-200/90 text-[11px] font-mono space-y-0.5 pl-1">
                  <li>Click <strong>"Advanced"</strong> at the bottom left of the Google consent window.</li>
                  <li>Click <strong>"Go to OoduaVerse (unsafe)"</strong> to authorize your login.</li>
                  <li>Or fill in your name below and click <strong>Register</strong> for instant direct registration.</li>
                </ol>
              </div>
            </div>

            <form onSubmit={handleRegisterUser} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Full Name */}
                <div className="space-y-1.5">
                  <label htmlFor="regName" className="block text-xs font-mono font-bold tracking-wider text-theme-secondary uppercase">
                    Citizen Display Name
                  </label>
                  <input
                    id="regName"
                    type="text"
                    value={regDisplayName}
                    onChange={(e) => setRegDisplayName(e.target.value)}
                    placeholder={regProvider === 'google' ? "Auto-fetched from Google Account" : "e.g. Kolawole Oyebanji"}
                    className="w-full px-4 py-2 bg-theme-main border border-theme-border/80 focus:border-theme-accent rounded-xl text-theme-primary text-xs focus:outline-none transition-all"
                    required={regProvider !== 'google'}
                  />
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <label htmlFor="regEmail" className="block text-xs font-mono font-bold tracking-wider text-theme-secondary uppercase">
                    Consolidated Email
                  </label>
                  <input
                    id="regEmail"
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder={regProvider === 'google' ? "Auto-fetched from Google Account" : "e.g. kola@yoruba.io"}
                    className="w-full px-4 py-2 bg-theme-main border border-theme-border/80 focus:border-theme-accent rounded-xl text-theme-primary text-xs focus:outline-none transition-all"
                    required={regProvider !== 'google'}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* OAuth Provider */}
                <div className="space-y-1.5">
                  <label htmlFor="regProvider" className="block text-xs font-mono font-bold tracking-wider text-theme-secondary uppercase">
                    SSO Auth Provider Handshake
                  </label>
                  <select
                    id="regProvider"
                    value={regProvider}
                    onChange={(e) => setRegProvider(e.target.value as any)}
                    className="w-full px-4 py-2 bg-theme-main border border-theme-border/80 focus:border-theme-accent rounded-xl text-theme-primary text-xs focus:outline-none transition-all"
                  >
                    <option value="google">Sign Up with Google OAuth</option>
                    <option value="facebook">Sign Up with Facebook Connect</option>
                    <option value="linkedin">Sign Up with LinkedIn Passport</option>
                  </select>
                </div>

                {/* Starting Ancestral Motif */}
                <div className="space-y-1.5">
                  <label htmlFor="regAvatar" className="block text-xs font-mono font-bold tracking-wider text-theme-secondary uppercase">
                    Starting Ancestral Motif
                  </label>
                  <select
                    id="regAvatar"
                    value={regAvatarId}
                    onChange={(e) => setRegAvatarId(e.target.value)}
                    className="w-full px-4 py-2 bg-theme-main border border-theme-border/80 focus:border-theme-accent rounded-xl text-theme-primary text-xs focus:outline-none transition-all"
                  >
                    {CULTURAL_MOTIFS.map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.meaning})</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Bio / Narrative */}
              <div className="space-y-1.5">
                <label htmlFor="regBio" className="block text-xs font-mono font-bold tracking-wider text-theme-secondary uppercase">
                  Sovereign Narrative (Bio)
                </label>
                <textarea
                  id="regBio"
                  value={regBio}
                  onChange={(e) => setRegBio(e.target.value)}
                  placeholder="Tell us your lineage, alignment or purpose in the OoduaVerse..."
                  rows={2}
                  className="w-full px-4 py-2 bg-theme-main border border-theme-border/80 focus:border-theme-accent rounded-xl text-theme-primary text-xs focus:outline-none transition-all resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isRegistering}
                className="w-full px-6 py-3 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-slate-950 font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
              >
                {isRegistering ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-slate-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>BEGIN TRANSACTION & BIND IMMUTABLE WALLET...</span>
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>REGISTER & EMIT WALLET ADDRESS</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* SQL Ledger Transaction Trace Console - Cyberpunk design */}
          {isConsoleOpen && (
            <div className="bg-black/95 rounded-2xl border border-yellow-500/30 overflow-hidden shadow-2xl font-mono text-xs">
              <div className="bg-slate-900 px-4 py-2 flex justify-between items-center border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-500/80"></span>
                  <span className="w-3 h-3 rounded-full bg-yellow-500/80"></span>
                  <span className="w-3 h-3 rounded-full bg-green-500/80"></span>
                  <span className="text-theme-accent text-[10px] font-bold uppercase tracking-wider ml-2">DeltaOS Ledger Console & DDL Trace</span>
                </div>
                <button 
                  onClick={() => setConsoleLogs([])}
                  className="text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white px-2 py-0.5 rounded border border-slate-700/60 cursor-pointer"
                >
                  Clear Log
                </button>
              </div>
              <div className="p-4 space-y-3 max-h-60 overflow-y-auto leading-relaxed">
                {consoleLogs.length === 0 ? (
                  <div className="text-slate-500 italic text-[11px]">
                    {`-- Listening for transactional ACID operations...`} <br/>
                    {`-- Run a "Weave Banner Art", "Update Profile", or "Register Citizen" action to view pg-DDL triggers.`}
                  </div>
                ) : (
                  consoleLogs.map((log, i) => (
                    <div key={i} className="space-y-1 border-b border-slate-900/60 pb-1.5 last:border-0 last:pb-0">
                      <div className="flex justify-between text-[9px] text-slate-500">
                        <span>[{log.timestamp}] OPERATION TRACE</span>
                        <span className={`font-bold ${
                          log.status === 'SUCCESS' ? 'text-emerald-400' : log.status === 'ERROR' ? 'text-red-400' : log.status === 'QUERY' ? 'text-amber-400' : 'text-cyan-400'
                        }`}>
                          {log.status}
                        </span>
                      </div>
                      <div className="text-amber-300 font-semibold">{log.command}</div>
                      <div className="text-slate-300 text-[11px] whitespace-pre-line">{log.details}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Device Camera Modal */}
      <CameraAvatarModal
        isOpen={isCameraModalOpen}
        userId={currentUser.id}
        onClose={() => setIsCameraModalOpen(false)}
        onPhotoSaved={handlePhotoSaved}
      />

      {/* Biometric Camera Liveness Modal */}
      <BiometricVerificationModal
        isOpen={isBiometricModalOpen}
        userId={currentUser.id}
        userName={currentUser.displayName}
        onClose={() => setIsBiometricModalOpen(false)}
        onVerified={(key) => {
          setIsBiometricVerified(true);
          setBiometricKey(key);
          onRefreshSession();
        }}
      />
    </div>
  );
};

export default IdentitySection;
