import {createRoot} from 'react-dom/client';
import {MusaiPairs} from '../../src/components/MusaiPairs';
import {PuzzlePicture} from '../../src/components/PuzzlePicture';
import {PhotoSigns} from '../../src/components/PhotoSigns';
import '../../src/index.css';
import '../../src/styles/osahitz.css';

createRoot(document.getElementById('root')!).render(<>
  <MusaiPairs/>
  <PuzzlePicture src="/irudiak/jeroglifiko-997.jpg" alt="Test"/>
  <PhotoSigns back={()=>{}}/>
</>);
