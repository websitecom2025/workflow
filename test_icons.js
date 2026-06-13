const lucide = require('lucide-react');
const icons = [
  'Lock', 'Search', 'Trash2', 'Printer', 'CheckCircle', 'X', 'Loader2', 'Clock',
  'Banknote', 'LogOut', 'ShieldCheck', 'CreditCard', 'Star', 'Wallet', 'QrCode',
  'Box', 'ArrowLeft', 'PlusCircle', 'Calendar', 'Gift', 'BellRing', 'UserPlus',
  'Menu', 'Receipt', 'WifiOff', 'Wifi', 'Scissors', 'ChefHat', 'Coffee', 'UtensilsCrossed'
];

console.log('--- Checking Lucide Icons ---');
icons.forEach(name => {
  if (lucide[name]) {
    console.log(`✅ ${name} exists`);
  } else {
    console.log(`❌ ${name} is UNDEFINED`);
  }
});
