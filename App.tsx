/**
 *
 *  Tune Tracker
 *  Copyright © 2024 Jonathan Hilliard

 *  This program is free software: you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation, either version 3 of the License, or
 *  (at your option) any later version.

 *  This program is distributed in the hope that it will be useful,
 *  but WITHOUT ANY WARRANTY; without even the implied warranty of
 *  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 *  GNU General Public License for more details.

 *  You should have received a copy of the GNU General Public License
 *  along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * @format
 */


import React, {useContext, useEffect, useLayoutEffect, useReducer, useState} from 'react';
import {NavigationContainer, useNavigation} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import * as SplashScreen from 'expo-splash-screen';
import TuneListDisplay from './components/TuneListDisplay.tsx';
import Editor from './components/Editor.tsx';
import Importer from './components/Importer.tsx';
import {
  View,
} from 'react-native';
import {standard, tune_draft, Status, standardDefaults, standard_composer} from './types.ts';
import OnlineDB from './OnlineDB.tsx';
import Settings from './components/Settings.tsx';
import {RealmProvider, useQuery, useRealm, Realm} from '@realm/react';
import Tune from './model/Tune.ts';
import Composer from './model/Composer.ts';
import Playlist from './model/Playlist.ts';
import {BSON} from 'realm';
import PlaylistViewer from './components/PlaylistViewer.tsx';
import {translateAttrFromStandardTune} from './DraftReducers/utils/translate.ts';
import Register from './components/Register.tsx';
import ProfileMenu from './components/ProfileMenu.tsx';
import {ThemeProvider, useTheme} from 'styled-components';
import {light, dark} from './Themes.tsx';
import {BgView, SafeBgView} from './Style.tsx';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AccountDeletion from './components/AccountDeletion.tsx';
import NewTuneSelector from './components/NewTuneSelector.tsx';
import MainMenu from './components/MainMenu.tsx';
import SetlistBuilder from './components/SetlistBuilder.tsx';
import Login from './components/Login.tsx';
import httpToServer from './http-to-server.ts';
import {Axios, AxiosError} from 'axios';

//Fonts (sorry lol)
import { useFonts } from '@expo-google-fonts/xmind/useFonts';
import { Xmind_100Thin } from '@expo-google-fonts/xmind/100Thin';
import { Xmind_200ExtraLight } from '@expo-google-fonts/xmind/200ExtraLight';
import { Xmind_300Light } from '@expo-google-fonts/xmind/300Light';
import { Xmind_400Regular } from '@expo-google-fonts/xmind/400Regular';
import { Xmind_500Medium } from '@expo-google-fonts/xmind/500Medium';
import { Xmind_600SemiBold } from '@expo-google-fonts/xmind/600SemiBold';
import { Xmind_700Bold } from '@expo-google-fonts/xmind/700Bold';
import { Xmind_800ExtraBold } from '@expo-google-fonts/xmind/800ExtraBold';
import { Xmind_900Black } from '@expo-google-fonts/xmind/900Black';
import { Xmind_100Thin_Italic } from '@expo-google-fonts/xmind/100Thin_Italic';
import { Xmind_200ExtraLight_Italic } from '@expo-google-fonts/xmind/200ExtraLight_Italic';
import { Xmind_300Light_Italic } from '@expo-google-fonts/xmind/300Light_Italic';
import { Xmind_400Regular_Italic } from '@expo-google-fonts/xmind/400Regular_Italic';
import { Xmind_500Medium_Italic } from '@expo-google-fonts/xmind/500Medium_Italic';
import { Xmind_600SemiBold_Italic } from '@expo-google-fonts/xmind/600SemiBold_Italic';
import { Xmind_700Bold_Italic } from '@expo-google-fonts/xmind/700Bold_Italic';
import { Xmind_800ExtraBold_Italic } from '@expo-google-fonts/xmind/800ExtraBold_Italic';
import { Xmind_900Black_Italic } from '@expo-google-fonts/xmind/900Black_Italic';

const Stack = createNativeStackNavigator();

function migration(oldRealm: Realm, newRealm: Realm){
  const keyMap = new Map([
    ["c", 0],
    ["c#", 1],
    ["db", 1],
    ["d", 2],
    ["d#", 3],
    ["eb", 3],
    ["e", 4],
    ["f", 5],
    ["f#", 6],
    ["gb", 6],
    ["g", 7],
    ["g#", 8],
    ["ab", 8],
    ["a", 9],
    ["a#", 10],
    ["bb", 10],
    ["b", 11],
  ])
  if(oldRealm.schemaVersion <= 6){
    //Migrate keyCenters to per-key confidence
    const oldObjects = oldRealm.objects(Tune);
    const newObjects = newRealm.objects(Tune);
    for (let i = 0; i < oldObjects.length; i++) {
      const oldObj = oldObjects[i];
      const newObj = newObjects[i];
      if(typeof oldObj.keyCenters !== "undefined"){
        //Old key centers were an array of strings.
        const oldKeys = oldObj.keyCenters as unknown as string[];
        //Just ignore a key if it doesn't exist in the map
        const newKeyMap = oldKeys.filter(key => keyMap.has(key.toLowerCase()))
          .map(key => keyMap.get(key.toLowerCase()) as number);
        const newKeys = [0,0,0,0,0,0,0,0,0,0,0,0];
        //Set the confidence of each key as proficient (3)
        newKeyMap.forEach(keyIndex => {newKeys[keyIndex] = 3})

        newObj.keyCenters = newKeys
      }
    }
  }
}
function App(): React.JSX.Element {
  const [dbState, dbDispatch] = useReducer(OnlineDB.reducer, {composers: [] as standard_composer[], standards: [] as standard[], status: Status.Failed, googleUser: undefined, appleUser: undefined, email: undefined});
  // Keep the splash screen visible while fonts load
  SplashScreen.preventAutoHideAsync();
  const [theme, setTheme] = useState(dark);
  const [loaded, error] = useFonts({
    Xmind_100Thin, 
    Xmind_200ExtraLight, 
    Xmind_300Light, 
    Xmind_400Regular, 
    Xmind_500Medium, 
    Xmind_600SemiBold, 
    Xmind_700Bold, 
    Xmind_800ExtraBold, 
    Xmind_900Black, 
    Xmind_100Thin_Italic, 
    Xmind_200ExtraLight_Italic, 
    Xmind_300Light_Italic, 
    Xmind_400Regular_Italic, 
    Xmind_500Medium_Italic, 
    Xmind_600SemiBold_Italic, 
    Xmind_700Bold_Italic, 
    Xmind_800ExtraBold_Italic, 
    Xmind_900Black_Italic
  });
  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
      if(error){
        throw(error)
      }
    }
    //SplashScreen.hide();
  }, [])
  if(!loaded && !error){
    return null;
  }
  return(
    <ThemeProvider theme={theme}>
      <OnlineDB.DbDispatchContext.Provider value={dbDispatch}>
        <OnlineDB.DbStateContext.Provider value={dbState}>
          <BgView style={{flex: 1}}>
            <RealmProvider schema={[Tune, Composer, Playlist]} schemaVersion={10} onMigration={migration}>
              <NavigationContainer>
                <InnerNavContainer setTheme={setTheme}>
                </InnerNavContainer>
              </NavigationContainer>
            </RealmProvider>
          </BgView>
        </OnlineDB.DbStateContext.Provider>
      </OnlineDB.DbDispatchContext.Provider>
    </ThemeProvider>
  );
}

function OuterImporter({setSelectedTune, setNewTune}:{setSelectedTune: Function, setNewTune: Function}){
  const composerQuery = useQuery(Composer);
  const allLocalComposers = useQuery(Composer);
  const realm = useRealm();
  const navigation = useNavigation();
  return (
    <SafeBgView>
      <Importer
        importingComposers={false}
        importingId={false}
        importFn={function(stand: standard, skipEditor = false){
          const tn: tune_draft = {};
          for(let attrPair of standardDefaults){
            const standardAttr = stand[attrPair[0]];
            const tuneAttrPair = translateAttrFromStandardTune(attrPair[0], standardAttr, composerQuery, realm)
            if(attrPair[0] !== "id" && typeof standardAttr !== "undefined"){
              tn[tuneAttrPair[0][0]] = tuneAttrPair[0][1];
            }
          }
          tn.dbId = stand['id'];
          tn.lastRecordedStandardChange = new Date();
          if(stand["Composers"]){
            const compDbIds = stand["Composers"].map(comp => comp.id)
            const localComps = allLocalComposers.filter(comp => comp.dbId && compDbIds.includes(comp.dbId));
            tn.composers = localComps;
            if(tn.composers.length !== stand["Composers"].length){
              //TODO: Optimize
              // Composer(s) are missing from localDB.
              // Finds all dbIds where there are no corresponding local entries
              const missingComposersIds = compDbIds.filter(id => 
                !localComps.some(dbComposer => dbComposer.dbId === id)
              );
              // Maps missing IDs to onineDB composers
              const missingComposers = missingComposersIds.map(missingCompId => 
                stand["Composers"]?.find(onlineComp => onlineComp.id === missingCompId)
              );
              realm.write(() => {
                for(const missingComp of missingComposers){
                  if(!missingComp){
                    //TODO: Handle error from composer not being found in OnlineDB
                  }else{
                    const createdComp = realm.create(Composer, {
                      id: new BSON.ObjectId(),
                      name: missingComp.name ? missingComp.name : "New Song",
                      birth: missingComp?.birth,
                      death: missingComp?.death,
                      dbId: missingComp.id,
                    })
                    tn.composers?.push(createdComp)
                  }
                }
              });
            }
          }
          if(skipEditor){
            realm.write(() => {
              //ensure this works
              const modifiedTune = tn;
              modifiedTune.id = new BSON.ObjectId();
              modifiedTune.dbId = stand.id;
              realm.create(Tune, modifiedTune as Tune);
            });
          }else{
            setSelectedTune(tn);
            setNewTune(true);
            navigation.goBack();
            navigation.navigate("Editor")
          }
        }}/>
    </SafeBgView>
  )
}
function InnerNavContainer({setTheme}:{setTheme: Function}){
  //The only reason this exists is to allow the axios interceptor to reach the login navigation screen.
  const [selectedTune, setSelectedTune]: [Tune | unknown, Function] = useState();
  const [selectedTunes, setSelectedTunes]: [Tune[], Function] = useState([]);
  const dbDispatch = useContext(OnlineDB.DbDispatchContext);
  const [newTune, setNewTune] = useState(false);
  const navigation = useNavigation();
  const http = httpToServer;
  const theme = useTheme();
  useEffect(
    function(){
      console.log("INITIAL INTERCEPTOR EFFECT, if this is called more then once then the interceptors will be broken!");
      http.interceptors.response.use(
        function onFulfilled(res){
          return res;
        },
        function onRejected(err){
          if(err instanceof AxiosError){
            if(err.response?.status === 401){
              navigation.navigate("Login")
            }
          }
          return Promise.reject(err);
        }
      );
    },[])
  useEffect(() => {
    console.log("App open")
    try{
      AsyncStorage.getItem("theme").then(thm => {
        if(thm !== null){
          const res = JSON.parse(thm);
          if(!res.name || !res.data){
            setTheme(dark);
          }else{
            setTheme(res.data);
          }
        }else{
          setTheme(dark);
        }
      })
    }catch(e){
      console.error("Error reading ");
      setTheme(dark);
    }
    OnlineDB.updateDispatch(dbDispatch);
  }, []);
  function toggleTheme(){
    if(theme === dark){
      try {
        AsyncStorage.setItem('theme', JSON.stringify({name: "light", data: light}));
      } catch (e) {
        console.error("Error saving theme");
      }
      setTheme(light);
    }else{
      try {
        AsyncStorage.setItem('theme', JSON.stringify({name: "dark", data: dark}));
      } catch (e) {
        console.error("Error saving theme");
      }
      setTheme(dark);
    }
  }
  return(
    <Stack.Navigator
      screenOptions={{headerShown: false}}
      initialRouteName='MainMenu'
    >
      <Stack.Group screenOptions={{presentation: "modal"}}>
        <Stack.Screen name="Login" component={Login}/>
        <Stack.Screen name="Register" component={Register}/>
        <Stack.Screen name="NewTuneSelector" component={NewTuneSelector}/>
      </Stack.Group>
      <Stack.Screen name="MainMenu" component={MainMenu}/>
      <Stack.Screen name="Editor">
        {(props) => <Editor
          selectedTune={selectedTune as Tune}
          newTune={newTune}
          setNewTune={setNewTune}
        />}
      </Stack.Screen>
      <Stack.Screen name="Importer">
        {(props) => 
          <OuterImporter setSelectedTune={setSelectedTune} setNewTune={setNewTune}/>
        }
      </Stack.Screen>
      <Stack.Screen name="SetlistBuilder" component={SetlistBuilder}/>
      <Stack.Screen name="TuneListDisplay">
        {(props) =>
          <SafeBgView>
            <View>
              <TuneListDisplay
                setSelectedTune={setSelectedTune}
                setNewTune={setNewTune}
                allowNewTune={true}
                selectMode={false}
                selectedTunes={selectedTunes}
                setSelectedTunes={setSelectedTunes}
              />
            </View>
          </SafeBgView>
        }
      </Stack.Screen>
      <Stack.Screen name="Settings">
        {(props) => 
          <Settings
            toggleTheme={toggleTheme}
          />
        }
      </Stack.Screen>
      <Stack.Screen name="AccountDeletion">
        {(props) => 
          <AccountDeletion/>
        }
      </Stack.Screen>
      <Stack.Screen name="ProfileMenu" component={ProfileMenu}/>
      <Stack.Screen name="PlaylistViewer">
        {(props) =>
          <SafeBgView>
            <View style={{flex:1}}>
              <PlaylistViewer/>
            </View>
          </SafeBgView>
        }
      </Stack.Screen>
    </Stack.Navigator>
  );
}
export default App;
