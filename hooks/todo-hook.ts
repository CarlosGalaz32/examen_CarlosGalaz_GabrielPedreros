
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert} from 'react-native';
import getTodoServicio, { Todo } from '../services/todo-servicio'; // Importa Todo
import { Usuario } from '../app/login';

export default function useTodoHook() {
    const [tasks, setTasks] = useState<Todo[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const getToken = async (): Promise<string | null> => {
        try {
            const usuarioJson = await AsyncStorage.getItem('usuarioSesion');
            if (usuarioJson) {
                const usuario: Usuario = JSON.parse(usuarioJson);
                return usuario.token;
            }
        } catch (error) {
            console.error('Error obteniendo token:', error);
        }
        return null;
    };

    const loadTasks = async () => {
        setIsLoading(true);
        const token = await getToken();
        if (!token) {
            setTasks([]);
            setIsLoading(false);
            return;
        }

        const todoService = getTodoServicio({ token });
        try {
            const respuesta = await todoService.getTodos();
            if (respuesta.success) {
                setTasks(respuesta.data.map(task => ({ ...task, completed: task.completed })));
            } else {
                setTasks([]);
            }
        } catch (error) {
            console.error('Error obteniendo tareas de la API:', error);
            setTasks([]);
        } finally {
            setIsLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadTasks();
        }, [])
    );

    const handleToggleComplete = async (taskId: string, completed: boolean) => {
        const token = await getToken();
        if (!token) {
            Alert.alert('Error', 'Sesión expirada. Inicia sesión de nuevo.');
            return;
        }

        const todoService = getTodoServicio({ token });
        try {
            await todoService.updateTodo(taskId, { completed });
            setTasks(prevTasks => prevTasks.map(t =>
                t.id === taskId ? { ...t, completed } : t
            ));
        } catch (error) {
            console.error('Error actualizando tarea:', error);
            Alert.alert('Error', 'No se pudo actualizar la tarea. Inténtalo de nuevo.');
        }
    };

    const handleDeleteTask = async (taskId: string) => {
        Alert.alert(
            "Confirmar Eliminación",
            "¿Estás seguro de que quieres eliminar esta tarea?",
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Eliminar",
                    style: "destructive",
                    onPress: async () => {
                        const token = await getToken();
                        if (!token) {
                            Alert.alert('Error', 'Sesión expirada. Inicia sesión de nuevo.');
                            return;
                        }

                        const todoService = getTodoServicio({ token });
                        try {
                            await todoService.deleteTodo(taskId);
                            setTasks(prevTasks => prevTasks.filter(t => t.id !== taskId));
                        } catch (error) {
                            console.error('Error eliminando tarea:', error);
                            Alert.alert('Error', 'No se pudo eliminar la tarea. Inténtalo de nuevo.');
                        }
                    }
                },
            ]
        );
    };

    return{
        tasks,
        isLoading,
        handleToggleComplete,
        handleDeleteTask,   
    }

}


